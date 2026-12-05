import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config, aiEnabled, ROOT } from './src/config.js';
import { openDb } from './src/db.js';
import { createCatalog, cleanFilters } from './src/search.js';
import { demoReply } from './src/demo.js';
import { runOpenAI } from './src/assistant.js';
import { productSvg } from './src/images.js';
import { createWindowLimiter, createDailyCounter, clientIp, safeEqual } from './src/ratelimit.js';
import { LABELS, num } from './src/labels.js';

const db = openDb();
const catalog = createCatalog(db);

// ── Abuse protection ────────────────────────────────────────────────────────
const perMinute = createWindowLimiter({ windowMs: 60_000, max: config.ratePerMinute });
const perHour = createWindowLimiter({ windowMs: 3_600_000, max: config.ratePerHour });
const general = createWindowLimiter({ windowMs: 60_000, max: 120 });
const authFails = createWindowLimiter({ windowMs: 15 * 60_000, max: 10 });
const aiPerIp = createDailyCounter(config.aiDailyCapPerIp);
const aiTotal = createDailyCounter(config.aiDailyCapTotal, 4);
setInterval(() => { perMinute.prune(); perHour.prune(); general.prune(); authFails.prune(); }, 5 * 60_000).unref();

// ── Helpers ─────────────────────────────────────────────────────────────────
const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
const sendJson = (res, status, obj, headers = {}) =>
  send(res, status, JSON.stringify(obj), { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });

async function readJson(req, limit = 20_000) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > limit) { const e = new Error('too large'); e.status = 413; throw e; }
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { const e = new Error('bad json'); e.status = 400; throw e; }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toInts = (v, max) => (Array.isArray(v) ? v.map((n) => parseInt(n, 10)).filter(Number.isInteger).slice(0, max) : []);

function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string' && h.content.trim())
    .slice(-config.maxHistoryMessages)
    .map((h) => ({ role: h.role, content: h.content.slice(0, 1200), shown: h.role === 'assistant' ? toInts(h.shown, 8).filter((id) => catalog.get(id)) : [] }));
}
function sanitizeState(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const f = cleanFilters(s.filters || {});
  return {
    filters: { ...f, exclude_ids: undefined },
    shown: toInts(s.shown, 8).filter((id) => catalog.get(id)),
    seen: toInts(s.seen, 40),
    asked: s.asked === true,
  };
}

function buildResponse(out, lang, mode, extra = {}) {
  const compareRes = out.compare ? catalog.compare(out.compare) : null;
  return {
    mode,
    reply: out.reply,
    products: out.productIds.map((id) => catalog.get(id)).filter(Boolean),
    compare: compareRes && compareRes.items.length >= 2 ? { items: compareRes.items, insights: compareRes.insights } : null,
    applied: out.applied || [],
    relaxed: (out.relaxed || []).map((k) => LABELS[lang].relaxed[k]).filter(Boolean),
    suggestions: out.suggestions || [],
    state: out.state,
    ...extra,
  };
}

// ── API handlers ────────────────────────────────────────────────────────────
function authorized(req, ip) {
  if (!config.accessCode) return true;
  return safeEqual(req.headers['x-access-code'] || '', config.accessCode);
}

async function handleChat(req, res) {
  const ip = clientIp(req);
  const m = perMinute.check(ip);
  const h = m.ok ? perHour.check(ip) : m;
  if (!m.ok || !h.ok) {
    const r = !m.ok ? m : h;
    return sendJson(res, 429, { error: 'rate_limited', retry_after: r.retryAfter }, { 'retry-after': String(r.retryAfter) });
  }
  if (!authorized(req, ip)) {
    const a = authFails.check(ip);
    if (!a.ok) return sendJson(res, 429, { error: 'rate_limited', retry_after: a.retryAfter }, { 'retry-after': String(a.retryAfter) });
    return sendJson(res, 401, { error: 'access_denied' });
  }
  let body;
  try { body = await readJson(req); }
  catch (e) { return sendJson(res, e.status || 400, { error: e.status === 413 ? 'too_large' : 'bad_request' }); }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) return sendJson(res, 400, { error: 'empty_message' });
  if (message.length > config.maxMessageChars) return sendJson(res, 400, { error: 'message_too_long', max: config.maxMessageChars });
  const lang = body.lang === 'en' ? 'en' : 'ar';
  const history = sanitizeHistory(body.history);
  const state = sanitizeState(body.state);

  let notice = null;
  if (aiEnabled()) {
    if (!aiPerIp.peek(ip) || !aiTotal.peek('all')) {
      notice = 'ai_cap_reached';
    } else {
      aiPerIp.hit(ip);
      aiTotal.hit('all');
      const t0 = Date.now();
      try {
        const out = await runOpenAI({ message, history, lang, catalog, state });
        console.log(`[chat] mode=openai ms=${Date.now() - t0} rounds=${out.toolRounds} products=${out.productIds.length}`);
        return sendJson(res, 200, buildResponse(out, lang, 'openai'));
      } catch (err) {
        console.error(`[chat] OpenAI failed: ${err.message}`);
        notice = 'ai_error';
      }
    }
  }
  const out = demoReply({ message, state, lang, catalog });
  console.log(`[chat] mode=demo${notice ? ` notice=${notice}` : ''} products=${out.productIds.length}`);
  return sendJson(res, 200, buildResponse(out, lang, 'demo', { notice }));
}

function handleSearch(req, res, url) {
  const ip = clientIp(req);
  const g = general.check(ip);
  if (!g.ok) return sendJson(res, 429, { error: 'rate_limited', retry_after: g.retryAfter });
  if (!authorized(req, ip)) return sendJson(res, 401, { error: 'access_denied' });
  const q = Object.fromEntries(url.searchParams);
  if (q.style) q.styles = q.style.split(',');
  if (q.exclude_ids) q.exclude_ids = q.exclude_ids.split(',');
  const r = catalog.search(q);
  return sendJson(res, 200, { filters: r.filters, relaxed: r.relaxed, count: r.items.length, products: r.items });
}

function productPage(res, id) {
  const p = catalog.get(id);
  if (!p) return send(res, 404, 'Not found', { 'content-type': 'text/plain; charset=utf-8' });
  const L = LABELS.ar;
  const stars = '★'.repeat(Math.round(p.rating)) + '☆'.repeat(5 - Math.round(p.rating));
  const off = p.old_price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const chips = (arr, first) => arr.map((v, i) => `<button type="button" class="chip${i === 0 && first ? ' on' : ''}">${esc(v)}</button>`).join('');
  const colors = p.colors.map((c) => L.colors[c] || c);
  const spec = [
    ['المتجر', p.store.name_ar],
    ['التصنيف', L.categories[p.category] || p.category],
    ['الفئة', L.audience[p.audience] || p.audience],
    colors.length ? ['الألوان المتوفرة', colors.join('، ')] : null,
    p.sizes.length ? ['المقاسات المتوفرة', p.sizes.join('، ')] : null,
    ['التقييم', `${p.rating} من 5 (${p.reviews} مراجعة)`],
    ['رقم المنتج', `SKU-${String(p.id).padStart(4, '0')}`],
  ].filter(Boolean).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  const store = catalog.stores().find((s) => s.id === p.store.id);
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(p.title_ar)} | ${esc(p.store.name_ar)}</title><link rel="icon" href="/brand-symbol.png" type="image/png"><link rel="stylesheet" href="/store.css"></head><body class="store">
<div class="sim"><a class="simb" href="/"><img class="simlogo" src="/brand-symbol.png" alt="">بديلك</a><span>صفحة محاكاة لمتجر خيالي. في النسخة الفعلية يفتح هذا الرابط صفحة المنتج في المتجر الأصلي.</span><a class="back" href="/">العودة إلى بديلك</a></div>
<header class="sbar"><div class="sbar-in"><div class="slogo" aria-hidden="true">${esc(p.store.name_ar.trim()[0])}</div><div><div class="sname">${esc(p.store.name_ar)}</div><div class="stag">${esc(store?.tagline_ar || '')}</div></div><div class="sgrow"></div><div class="sfind" aria-hidden="true">ابحث في المتجر…</div><div class="scart">السلة <b id="cartn">0</b></div></div></header>
<main class="wrap">
<nav class="crumb"><a href="/">بديلك</a> › ${esc(p.store.name_ar)} › ${esc(L.categories[p.category] || '')}</nav>
<div class="prod">
<div class="pimg"><img src="${esc(p.image)}" alt="${esc(p.title_ar)}"></div>
<div>
<h1>${esc(p.title_ar)}</h1><div class="en" dir="ltr">${esc(p.title_en)}</div>
<div class="rate"><span class="stars" aria-hidden="true">${stars}</span><span>${p.rating} (${p.reviews} مراجعة)</span></div>
<div class="price"><span class="now">${num(p.price)} ر.س</span>${p.old_price ? `<span class="old">${num(p.old_price)} ر.س</span><span class="off">وفّر ${off}%</span>` : ''}</div>
<div class="vat">الأسعار شاملة ضريبة القيمة المضافة</div>
<div class="stock">متوفر في المخزون</div>
${colors.length ? `<div class="opt"><h2>اللون</h2><div class="chips">${chips(colors, true)}</div></div>` : ''}
${p.sizes.length ? `<div class="opt"><h2>المقاس</h2><div class="chips">${chips(p.sizes, false)}</div></div>` : ''}
<div class="cta"><button type="button" class="b p" id="add">أضف إلى السلة</button><a class="b" href="/">العودة إلى بديلك</a></div>
<div class="note" id="note">هذه صفحة محاكاة: لا تتم أي عملية شراء هنا. في المتجر الحقيقي يكتمل الدفع والشحن على موقع المتجر نفسه.</div>
<div class="perks"><div>شحن لجميع المدن</div><div>إرجاع خلال 14 يومًا</div><div>دفع عند الاستلام</div></div>
</div></div>
<section class="sec"><h2>وصف المنتج</h2><p>${esc(p.desc_ar)}</p><p dir="ltr" class="en">${esc(p.desc_en)}</p></section>
<section class="sec"><h2>المواصفات</h2><table class="spec"><tbody>${spec}</tbody></table></section>
</main>
<footer class="sfoot">${esc(p.store.name_ar)} · متجر خيالي لأغراض العرض فقط</footer>
<script src="/store.js"></script></body></html>`;
  send(res, 200, html, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
}

async function serveStatic(res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, 'public', rel));
  if (!file.startsWith(path.join(ROOT, 'public') + path.sep)) return send(res, 403, 'Forbidden');
  try {
    const data = await fs.readFile(file);
    const ext = path.extname(file);
    send(res, 200, data, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=300' });
  } catch {
    send(res, 404, 'Not found', { 'content-type': 'text/plain; charset=utf-8' });
  }
}

// ── Router ──────────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;
    if (pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, mode: aiEnabled() ? 'openai' : 'demo', products: catalog.count(), accessRequired: Boolean(config.accessCode), maxMessageChars: config.maxMessageChars });
    }
    if (pathname === '/api/auth' && req.method === 'POST') {
      const ip = clientIp(req);
      const a = authFails.check(ip);
      if (!a.ok) return sendJson(res, 429, { error: 'rate_limited', retry_after: a.retryAfter });
      return authorized(req, ip) ? sendJson(res, 200, { ok: true }) : sendJson(res, 401, { error: 'access_denied' });
    }
    if (pathname === '/api/chat') {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' }, { allow: 'POST' });
      return await handleChat(req, res);
    }
    if (pathname === '/api/search' && req.method === 'GET') return handleSearch(req, res, url);
    if (pathname === '/api/compare' && req.method === 'GET') {
      const g = general.check(clientIp(req));
      if (!g.ok) return sendJson(res, 429, { error: 'rate_limited', retry_after: g.retryAfter });
      const ids = String(url.searchParams.get('ids') || '').split(',').map((n) => parseInt(n, 10)).filter(Number.isInteger).slice(0, 4);
      const c = catalog.compare(ids);
      return sendJson(res, c.items.length >= 2 ? 200 : 400, c.items.length >= 2 ? c : { error: 'need_two_products' });
    }
    if (pathname === '/api/stores' && req.method === 'GET') return sendJson(res, 200, { stores: catalog.stores() });
    let m;
    if ((m = pathname.match(/^\/img\/(\d+)\.svg$/))) {
      const p = catalog.get(m[1]);
      if (!p) return send(res, 404, 'Not found');
      return send(res, 200, productSvg(p.id, p.icon), { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' });
    }
    if ((m = pathname.match(/^\/p\/(\d+)$/))) return productPage(res, m[1]);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return await serveStatic(res, pathname);
  } catch (err) {
    console.error('[server] unhandled', err);
    if (!res.headersSent) sendJson(res, 500, { error: 'server_error' });
    else res.end();
  }
});

server.listen(config.port, config.host, () => {
  console.log(`Daleel running on http://localhost:${config.port}  (assistant mode: ${aiEnabled() ? `OpenAI ${config.openaiModel}, fallback: ${config.fallbackModel || 'none'}` : 'DEMO — no AI'})`);
  if (config.accessCode) console.log('Access code protection: ON');
});

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));
