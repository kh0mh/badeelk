const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
};

const I18N = {
  ar: {
    brand: 'بديلك', newChat: 'محادثة جديدة', heroTitle: 'ماذا تريد أن تشتري اليوم؟',
    heroSub: 'اشرح لي احتياجك بطريقتك، وسأبحث لك في عدة متاجر وأقارن لك الخيارات.',
    inputLabel: 'رسالتك', placeholder: 'اكتب ما تبحث عنه…', send: 'إرسال',
    fine: 'متاجر ومنتجات وأسعار تجريبية لأغراض العرض فقط. الشراء يتم من المتجر الأصلي.',
    compareNow: 'قارن المحدد', clear: 'مسح', selected: (n) => `تم اختيار ${n} للمقارنة`,
    gateTitle: 'رمز الدخول', gateText: 'هذه النسخة التجريبية خاصة. أدخل رمز الدخول الذي أُرسل إليك.', enter: 'دخول', gateBad: 'الرمز غير صحيح.',
    sar: 'ر.س', view: 'عرض في المتجر', compare: 'قارن', understood: 'فهمت طلبك:', relaxed: 'خفّفت:',
    demoBanner: 'الوضع التجريبي: المساعد هنا يعمل بقواعد بسيطة وليس بذكاء اصطناعي حقيقي. أضف مفتاح OpenAI على الخادم لتفعيله.',
    modeDemo: 'وضع تجريبي (بدون AI)', modeAi: 'مدعوم بالذكاء الاصطناعي',
    noticeCap: 'تم بلوغ الحد اليومي لطلبات الذكاء الاصطناعي، فتم الرد بالوضع التجريبي.',
    noticeErr: 'تعذر الاتصال بخدمة الذكاء الاصطناعي حاليًا، فتم الرد بالوضع التجريبي.',
    rate: (s) => `طلبات كثيرة في وقت قصير. حاول بعد ${s} ثانية.`, neterr: 'تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.', srv: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
    long: (n) => `الرسالة طويلة (الحد ${n} حرفًا).`,
    rows: { store: 'المتجر', price: 'السعر', rating: 'التقييم', colors: 'الألوان', sizes: 'المقاسات', audience: 'الفئة' },
    cheapest: 'الأرخص', best: 'الأعلى تقييمًا', reviews: 'مراجعة', off: 'خصم',
    examples: ['أريد هدية لأختي بمناسبة تخرجها، ميزانيتي 200 ريال، وتحب الأشياء الأنيقة', 'ابغى سماعة عزل صوت بسعر اقل من 300 ريال وتقييمها فوق 4.5', 'أبحث عن تيشيرت رسمي مقاس Medium باللون الأزرق بين 60 و80 ريال', 'عطر رجالي حتى 200 ريال'],
    colors: { black: 'أسود', white: 'أبيض', blue: 'أزرق', navy: 'كحلي', gray: 'رمادي', beige: 'بيج', green: 'أخضر', red: 'أحمر', brown: 'بني', pink: 'وردي', gold: 'ذهبي', silver: 'فضي', burgundy: 'عنابي' },
    aud: { women: 'نسائي', men: 'رجالي', kids: 'أطفال', unisex: 'للجنسين' }, dash: '—',
  },
  en: {
    brand: 'Badeelk', newChat: 'New chat', heroTitle: 'What would you like to buy today?',
    heroSub: 'Describe what you need in your own words. I will search several stores and compare the options.',
    inputLabel: 'Your message', placeholder: 'Type what you are looking for…', send: 'Send',
    fine: 'Demo stores, products and prices for presentation only. Purchases happen on the original store.',
    compareNow: 'Compare selected', clear: 'Clear', selected: (n) => `${n} selected to compare`,
    gateTitle: 'Access code', gateText: 'This demo is private. Enter the access code you were sent.', enter: 'Enter', gateBad: 'Wrong code.',
    sar: 'SAR', view: 'View in store', compare: 'Compare', understood: 'I understood:', relaxed: 'Relaxed:',
    demoBanner: 'Demo mode: the assistant here uses simple rules, not real AI. Add an OpenAI key on the server to enable it.',
    modeDemo: 'Demo mode (no AI)', modeAi: 'AI-powered',
    noticeCap: 'The daily AI request limit was reached, so this reply came from demo mode.',
    noticeErr: 'The AI service is unavailable right now, so this reply came from demo mode.',
    rate: (s) => `Too many requests. Try again in ${s}s.`, neterr: 'Cannot reach the server. Check your connection and retry.', srv: 'Something went wrong. Please try again.',
    long: (n) => `Message too long (max ${n} characters).`,
    rows: { store: 'Store', price: 'Price', rating: 'Rating', colors: 'Colors', sizes: 'Sizes', audience: 'Audience' },
    cheapest: 'Cheapest', best: 'Best rated', reviews: 'reviews', off: 'off',
    examples: ['A graduation gift for my sister, budget 200 SAR, she likes elegant things', 'Noise-cancelling headphones under 300 SAR rated above 4.5', 'Formal t-shirt size M, blue, between 60 and 80 SAR', "Men's perfume up to 200 SAR"],
    colors: { black: 'Black', white: 'White', blue: 'Blue', navy: 'Navy', gray: 'Gray', beige: 'Beige', green: 'Green', red: 'Red', brown: 'Brown', pink: 'Pink', gold: 'Gold', silver: 'Silver', burgundy: 'Burgundy' },
    aud: { women: "Women's", men: "Men's", kids: 'Kids', unisex: 'Unisex' }, dash: '—',
  },
};

const S = {
  lang: store.get('lang') === 'en' ? 'en' : 'ar',
  log: [], state: null, mode: 'demo', busy: false, access: store.sget('access') || '',
  picks: new Set(), max: 500,
};
const t = () => I18N[S.lang];

// Keep the conversation when the user opens a store page and comes back (3 hours).
const CHAT_KEY = 'badeelk_chat_v1';
function saveChat() {
  try {
    const log = S.log.filter((m) => !m.typing && !m.errKey);
    localStorage.setItem(CHAT_KEY, JSON.stringify({ t: Date.now(), log, state: S.state }));
  } catch { /* storage unavailable */ }
}
function loadChat() {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAT_KEY) || 'null');
    if (!raw || !Array.isArray(raw.log) || Date.now() - raw.t > 3 * 3600 * 1000) return;
    S.log = raw.log;
    S.state = raw.state || null;
  } catch { /* ignore */ }
}
function clearChat() { try { localStorage.removeItem(CHAT_KEY); } catch { /* ignore */ } }

// ── DOM helpers ────────────────────────────────────────────────────────────
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
}
const money = (v) => `${Number.isInteger(v) ? v : v.toFixed(2)} ${t().sar}`;
const pTitle = (p) => (S.lang === 'ar' ? p.title_ar : p.title_en);
const pStore = (p) => (S.lang === 'ar' ? p.store.name_ar : p.store.name_en);
const pDesc = (p) => (S.lang === 'ar' ? p.desc_ar : p.desc_en);

function productCard(p) {
  const T = t();
  const colors = p.colors.map((c) => T.colors[c] || c).join(S.lang === 'ar' ? '، ' : ', ');
  const off = p.old_price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const box = el('input', { type: 'checkbox', 'data-id': p.id, onchange: (e) => togglePick(p.id, e.target.checked) });
  box.checked = S.picks.has(p.id);
  return el('article', { class: 'card' },
    el('a', { href: p.url, target: '_blank', rel: 'noopener', tabindex: '-1', 'aria-hidden': 'true' }, el('img', { src: p.image, alt: '', loading: 'lazy' })),
    el('div', { class: 'card-b' },
      el('div', { class: 'store', text: pStore(p) }),
      el('h3', {}, el('a', { href: p.url, target: '_blank', rel: 'noopener', text: pTitle(p) })),
      el('div', { class: 'price' }, money(p.price), p.old_price ? el('s', { text: money(p.old_price) }) : null, off ? el('span', { class: 'save', text: `${off}% ${T.off}` }) : null),
      el('div', { class: 'meta', text: `★ ${p.rating} (${p.reviews} ${T.reviews})` }),
      el('div', { class: 'meta', text: pDesc(p) }),
      colors ? el('div', { class: 'meta', text: `${T.rows.colors}: ${colors}` }) : null,
      p.sizes.length ? el('div', { class: 'meta', text: `${T.rows.sizes}: ${p.sizes.join(' · ')}` }) : null,
      el('div', { class: 'card-f' },
        el('a', { class: 'btn primary', href: p.url, target: '_blank', rel: 'noopener', text: T.view }),
        el('label', { class: 'cmp' }, box, T.compare))));
}

function compareTable(c) {
  const T = t();
  const ins = c.insights;
  const tag = (p, ...ids) => (ids.some(Boolean) ? null : null);
  const head = el('tr', {}, el('th', { scope: 'col' }),
    ...c.items.map((p) => el('th', { scope: 'col' },
      el('img', { src: p.image, alt: '' }),
      el('a', { href: p.url, target: '_blank', rel: 'noopener', text: pTitle(p) }))));
  const row = (label, fn) => el('tr', {}, el('th', { scope: 'row', text: label }), ...c.items.map((p) => el('td', {}, fn(p))));
  const win = (txt) => el('span', { class: 'win', text: txt });
  const rows = [
    row(T.rows.store, (p) => pStore(p)),
    row(T.rows.price, (p) => [money(p.price), ins && p.id === ins.cheapest_id ? win(T.cheapest) : null]),
    row(T.rows.rating, (p) => [`★ ${p.rating} (${p.reviews})`, ins && p.id === ins.best_rated_id ? win(T.best) : null]),
    row(T.rows.colors, (p) => p.colors.map((x) => T.colors[x] || x).join(S.lang === 'ar' ? '، ' : ', ') || T.dash),
    row(T.rows.sizes, (p) => p.sizes.join(' · ') || T.dash),
    row(T.rows.audience, (p) => T.aud[p.audience] || p.audience),
    el('tr', {}, el('th', { scope: 'row' }), ...c.items.map((p) => el('td', {}, el('a', { class: 'btn small primary', href: p.url, target: '_blank', rel: 'noopener', text: T.view })))),
  ];
  return el('div', { class: 'tablewrap' }, el('table', { class: 'cmp-t' }, el('thead', {}, head), el('tbody', {}, rows)));
}

// ── Rendering ──────────────────────────────────────────────────────────────
function render() {
  const T = t();
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = S.lang === 'ar' ? 'بديلك — مساعد التسوق الذكي' : 'Badeelk — AI Shopping Assistant';
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = T[n.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = T[n.dataset.i18nPh]; });
  $('langBtn').textContent = S.lang === 'ar' ? 'EN' : 'عربي';
  document.body.classList.toggle('started', S.log.length > 0);

  const ex = $('examples');
  ex.replaceChildren(...T.examples.map((q) => el('button', { class: 'chip', type: 'button', role: 'listitem', text: q, onclick: () => ask(q) })));

  const badge = $('modeBadge');
  badge.hidden = false;
  badge.className = `badge ${S.mode === 'openai' ? 'ai' : 'demo'}`;
  badge.textContent = S.mode === 'openai' ? T.modeAi : T.modeDemo;
  const banner = $('demoBanner');
  banner.hidden = S.mode === 'openai';
  banner.textContent = T.demoBanner;

  const log = $('log');
  log.replaceChildren(...S.log.map(renderMsg));
  updateCompareBar();
}

function renderMsg(m) {
  const T = t();
  if (m.role === 'user') return el('div', { class: 'msg user' }, el('div', { class: 'bubble', text: m.content }));
  if (m.typing) return el('div', { class: 'msg bot' }, el('div', { class: 'bubble' }, el('span', { class: 'dots', 'aria-label': '…' }, el('i'), el('i'), el('i'))));
  const text = m.errKey ? (typeof T[m.errKey] === 'function' ? T[m.errKey](m.errArg) : T[m.errKey]) : m.content;
  const box = el('div', { class: `msg bot${m.errKey ? ' err' : ''}` }, el('div', { class: 'bubble', text }));
  if (m.notice) box.append(el('div', { class: 'tags' }, el('span', { class: 'tag warn', text: m.notice === 'ai_cap_reached' ? T.noticeCap : T.noticeErr })));
  if (m.applied?.length) box.append(el('div', { class: 'tags' }, el('span', { class: 'tags-label', text: T.understood }), ...m.applied.map((a) => el('span', { class: 'tag', text: a }))));
  if (m.relaxed?.length) box.append(el('div', { class: 'tags' }, el('span', { class: 'tags-label', text: T.relaxed }), ...m.relaxed.map((a) => el('span', { class: 'tag warn', text: a }))));
  if (m.products?.length) box.append(el('div', { class: 'grid' }, m.products.map(productCard)));
  if (m.compare) box.append(compareTable(m.compare));
  if (m.suggestions?.length && m.last) box.append(el('div', { class: 'sugg' }, m.suggestions.map((s) => el('button', { class: 'chip', type: 'button', text: s, onclick: () => ask(s) }))));
  return box;
}

function scrollDown() { requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })); }

// ── Compare selection ──────────────────────────────────────────────────────
function togglePick(id, on) {
  if (on) {
    if (S.picks.size >= 4) { document.querySelectorAll(`input[data-id="${id}"]`).forEach((b) => (b.checked = false)); return; }
    S.picks.add(id);
  } else S.picks.delete(id);
  document.querySelectorAll(`input[data-id="${id}"]`).forEach((b) => (b.checked = on && S.picks.has(id)));
  updateCompareBar();
}
function updateCompareBar() {
  $('compareBar').hidden = S.picks.size < 2;
  $('compareCount').textContent = t().selected(S.picks.size);
}
async function compareSelected() {
  const ids = [...S.picks];
  if (ids.length < 2) return;
  try {
    const r = await fetch(`/api/compare?ids=${ids.join(',')}`);
    if (!r.ok) throw new Error();
    const c = await r.json();
    S.log.push({ role: 'assistant', content: S.lang === 'ar' ? 'هذه المقارنة بين المنتجات التي اخترتها:' : 'Here is the comparison of the products you selected:', compare: c, shown: ids });
    S.picks.clear();
    saveChat();
    render(); scrollDown();
  } catch { pushError('srv'); }
}

// ── Chat ───────────────────────────────────────────────────────────────────
function pushError(key, arg) {
  S.log = S.log.filter((m) => !m.typing);
  S.log.push({ role: 'assistant', errKey: key, errArg: arg, content: '' });
  render(); scrollDown();
}

async function ask(text) {
  text = String(text ?? '').trim();
  if (!text || S.busy) return;
  if (text.length > S.max) { pushError('long', S.max); return; }
  S.busy = true; $('send').disabled = true;
  S.log.forEach((m) => { m.last = false; });
  const history = S.log.filter((m) => !m.typing && !m.errKey && m.content).map((m) => ({ role: m.role, content: m.content, shown: m.products?.map((p) => p.id) ?? m.compare?.items.map((p) => p.id) ?? [] }));
  S.log.push({ role: 'user', content: text });
  S.log.push({ role: 'assistant', typing: true });
  $('input').value = ''; autosize();
  render(); scrollDown();
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-access-code': S.access },
      body: JSON.stringify({ message: text, lang: S.lang, history, state: S.state }),
    });
    if (res.status === 401) { S.log = S.log.filter((m) => !m.typing); showGate(); return; }
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return pushError('rate', data.retry_after || 30);
    if (res.status === 400 && data.error === 'message_too_long') return pushError('long', data.max);
    if (!res.ok) return pushError('srv');
    S.state = data.state;
    S.mode = data.mode;
    S.log = S.log.filter((m) => !m.typing);
    S.log.push({ role: 'assistant', content: data.reply, products: data.products, compare: data.compare, applied: data.applied, relaxed: data.relaxed, suggestions: data.suggestions, notice: data.notice, last: true });
    saveChat();
    render(); scrollDown();
  } catch { pushError('neterr'); }
  finally { S.busy = false; $('send').disabled = false; $('input').focus({ preventScroll: true }); }
}

// ── Access gate ────────────────────────────────────────────────────────────
function showGate() { $('gate').hidden = false; $('gateInput').focus(); }
$('gateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('gateInput').value.trim();
  const r = await fetch('/api/auth', { method: 'POST', headers: { 'x-access-code': code } }).catch(() => null);
  if (r && r.ok) { S.access = code; store.sset('access', code); $('gate').hidden = true; $('gateErr').hidden = true; render(); }
  else { $('gateErr').textContent = t().gateBad; $('gateErr').hidden = false; }
});

// ── Wiring ─────────────────────────────────────────────────────────────────
function autosize() { const i = $('input'); i.style.height = 'auto'; i.style.height = `${Math.min(i.scrollHeight, 140)}px`; }
$('composer').addEventListener('submit', (e) => { e.preventDefault(); ask($('input').value); });
$('input').addEventListener('input', autosize);
$('input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask($('input').value); } });
$('langBtn').addEventListener('click', () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; store.set('lang', S.lang); render(); });
$('newChat').addEventListener('click', () => { S.log = []; S.state = null; S.picks.clear(); clearChat(); render(); window.scrollTo({ top: 0 }); });
$('compareGo').addEventListener('click', compareSelected);
$('compareClear').addEventListener('click', () => { S.picks.clear(); document.querySelectorAll('.cmp input').forEach((b) => (b.checked = false)); updateCompareBar(); });

(async function init() {
  loadChat();
  render();
  try {
    const h = await (await fetch('/api/health')).json();
    S.mode = h.mode; S.max = h.maxMessageChars || 500;
    if (h.accessRequired && !S.access) showGate();
  } catch { /* offline: keep defaults */ }
  render();
})();
