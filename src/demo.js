// Demo mode: a deterministic, rule-based "assistant" used when no OPENAI_API_KEY is configured.
// It is NOT artificial intelligence. It parses budget / color / size / store / occasion keywords
// with regular expressions and runs the same catalogue search the real assistant uses.
import { norm, stem, STOPWORDS } from './text.js';
import { STORE_ALIASES, canonColor, SIZE_ALIASES } from './search.js';
import { LABELS, num, storeName, title, appliedLabels } from './labels.js';

const NUM = '(\\d+(?:\\.\\d+)?)';
const CUR = '(?:\\s*(?:ريال|ريالا|ريالات|sar|sr|ر س|riyals?))?';
const re = (s) => new RegExp(s);

const RX = {
  rangeA: re(`(?:بين|من|between|from)\\s*${NUM}${CUR}\\s*(?:و|الي|to|and|-)\\s*${NUM}`),
  rangeB: re(`${NUM}${CUR}\\s*(?:-|الي|to)\\s*${NUM}`),
  min: re(`(?:اكثر من|اعلي من|اكبر من|فوق|above|over|more than|at least|minimum|starting from)\\s*${NUM}`),
  max: re(`(?:اقل من|اقل|دون|تحت|لا تزيد عن|لا يزيد عن|لا تتجاوز|لا يتجاوز|حد اقصي|الحد الاقصي|حتي|ميزانيتي(?: هي)?|ميزانيه(?: هي)?|بحدود|ضمن|بسعر|سعر|under|below|less than|up to|within|max|maximum|budget(?: is)?|at most|not more than|price)\\s*(?:ال)?${NUM}`),
  around: re(`(?:حوالي|تقريبا|نحو|around|about|approximately|approx)\\s*${NUM}`),
  lone: re(`${NUM}\\s*(?:ريال|ريالا|ريالات|sar|sr|ر س|riyals?)`),
  compare: /(?:^|\s)(?:قارن\S*|مقارنه|الفرق بين|compare|comparison|difference between|versus|vs)(?=\s|$)/,
  cheaper: /(?:^|\s)(?:ارخص|ارخص\S*|اوفر|اقل سعرا|اقل تكلفه|رخيص\S*|cheaper|cheapest|cheap|less expensive|lower price|more affordable)(?=\s|$)/,
  pricier: /(?:^|\s)(?:اغلي|اغلي\S*|اكثر فخامه|pricier|more expensive|higher end|higher-end)(?=\s|$)/,
  topRated: /(?:^|\s)(?:اعلي تقييم\S*|افضل تقييم\S*|الاعلي تقييما|best rated|highest rated|top rated|best reviewed)(?=\s|$)/,
  more: /(?:^|\s)(?:المزيد|مزيد|غيرها|غيره|غيرهم|خيارات اخري|خيارات ثانيه|شي ثاني|شيء ثاني|اخري|more options|show more|more|others|other options|something else|different ones|next)(?=\s|$)/,
  reset: /(?:^|\s)(?:ابدا من جديد|من جديد|محادثه جديده|بحث جديد|start over|new search|reset)(?=\s|$)/,
  rating: re(`(?:تقييم\\S*|تقييمات\\S*|rating|rated|ratings|stars?)\\s*(?:هو|ها)?\\s*(?:فوق|اكثر من|اعلي من|اكبر من|اعلي|على|above|over|more than|at least|min(?:imum)?|>=?)?\\s*([0-5](?:\\.\\d+)?)(?=\\s|$)`),
  rating2: re(`(?:فوق|اكثر من|اعلي من|above|over|at least)\\s*([0-5](?:\\.\\d+)?)\\s*(?:نجوم|نجمه|stars?)`),
  anyStore: /(?:^|\s)(?:كل المتاجر|اي متجر|جميع المتاجر|all stores|any store)(?=\s|$)/,
  housewarming: /(?:^|\s)(?:منزل جديد|بيت جديد|شقه جديده|housewarming|new home|new house)(?=\s|$)/,
  birthdayPhrase: /(?:^|\s)(?:عيد ميلاد|birthday|bday)(?=\s|$)/,
  thanks: /^(?:شكرا|شكرا لك|مشكور|thanks|thank you|thx)(?=\s|$)/,
  greeting: /^(?:مرحبا|اهلا|هلا|السلام عليكم|سلام|هاي|hi|hello|hey|good morning|صباح الخير|مساء الخير)(?=\s|$)/,
  help: /(?:ماذا تستطيع|ماذا تقدر|كيف تعمل|كيف استخدم|what can you do|how do you work|^help$)/,
};

const RECIPIENTS = {
  women: 'اختي اخت امي ماما والدتي زوجتي زوجه صديقتي صاحبتي زميلتي بنتي ابنتي خالتي عمتي جدتي حرمتي mother mom mum sister wife girlfriend women woman ladies lady girl girls نسائي نساء بنات حريمي',
  men: 'ابوي والدي بابا اخوي اخي زوجي صديقي صاحبي زميلي خالي عمي جدي father dad brother husband boyfriend men man boy boys رجالي رجال شباب',
  kids: 'طفل طفله اطفال طفلي طفلتي ولدي بنوته كيدز kid kids child children',
};
const RECIPIENT_MAP = new Map(Object.entries(RECIPIENTS).flatMap(([a, ws]) => ws.split(' ').map((w) => [w, a])));

const OCCASION_STARTS = [
  ['graduation', ['تخرج', 'graduat']],
  ['wedding', ['زواج', 'زفاف', 'عرس', 'خطوبه', 'wedding', 'engagement', 'marriage']],
  ['ramadan', ['رمضان', 'ramadan']],
  ['anniversary', ['ذكري', 'anniversary']],
  ['eid', ['عيد', 'eid']],
];
const STYLE_STARTS = [
  ['elegant', ['انيق', 'اناق', 'elegan', 'راقي']],
  ['casual', ['كاجوال', 'casual']],
  ['sporty', ['رياضي', 'sporty', 'sport']],
  ['modern', ['عصري', 'حديث', 'modern']],
  ['classic', ['كلاسيك', 'classic', 'تقليدي']],
  ['minimal', ['بسيط', 'minimal', 'هادي', 'simple']],
  ['luxury', ['فخم', 'فاخر', 'luxur', 'premium']],
];
const ORDINALS = { اول: 0, اولي: 0, ثاني: 1, ثانيه: 1, ثالث: 2, رابع: 3, خامس: 4, سادس: 5, first: 0, '1st': 0, second: 1, '2nd': 1, third: 2, '3rd': 2, fourth: 3, '4th': 3, fifth: 4, sixth: 5, اخير: -1, last: -1 };
const EXTRA_STOP = new Set('بعمر عمر عمرها عمره سنه سنوات سنين بمناسبه مناسبه للمناسبه يتراوح تتراوح بمبلغ مبلغ هديتي سعوديا سعودي سعوديه ريالا ريالات'.split(' '));

const isStop1 = (t) => STOPWORDS.has(t) || STOPWORDS.has(stem(t)) || EXTRA_STOP.has(t);
// Also handles the attached conjunction: وتحب = و + تحب
const isStop = (t) => isStop1(t) || (t.length >= 3 && t.startsWith('و') && isStop1(t.slice(1)));
const rmRe = (n, rx) => n.replace(new RegExp(rx.source, 'g'), ' ');

function lexKeys(t) {
  const k = [t, stem(t)];
  if (t.startsWith('لل')) k.push('ال' + t.slice(2), stem('ال' + t.slice(2)));
  else if (t.startsWith('ل') && t.length > 3) k.push(t.slice(1), stem(t.slice(1)));
  return k;
}

/** Extract structured filters + intents from one user message. */
export function parseMessage(message, shownCount = 0) {
  let n = ' ' + norm(message) + ' ';
  const out = { f: {}, intent: {}, ordinals: [], gift: false, hasQuery: false };
  const take = (rx) => {
    const m = n.match(rx);
    if (m) n = rmRe(n, rx);
    return m;
  };

  if (take(RX.reset)) out.intent.reset = true;
  if (take(RX.anyStore)) out.f.store = null, (out.intent.clearStore = true);
  for (const [id, rx] of STORE_ALIASES) {
    if (rx.test(n)) { out.f.store = id; n = rmRe(n, rx); }
  }
  if (take(RX.compare)) out.intent.compare = true;
  if (take(RX.topRated)) out.intent.topRated = true;
  if (take(RX.pricier)) out.intent.pricier = true;
  if (take(RX.cheaper)) out.intent.cheaper = true;
  if (take(RX.more)) out.intent.more = true;

  // Ordinals ("the second one", "#2") only make sense after results were shown.
  const numRef = n.match(/(?:رقم|number|no|#)\s*(\d)\b/);
  if (numRef && shownCount) { out.ordinals.push(+numRef[1] - 1); n = n.replace(numRef[0], ' '); }

  // Occasions that are phrases
  if (take(RX.housewarming)) out.f.occasion = 'housewarming';
  if (take(RX.birthdayPhrase)) out.f.occasion = 'birthday';

  // Size
  let m;
  if ((m = n.match(/(?:^|\s)(?:دبل اكس لارج|xx ?large|2 ?xl)(?=\s)/))) { out.f.size = 'XXL'; n = n.replace(m[0], ' '); }
  else if ((m = n.match(/(?:^|\s)(?:اكس لارج|اكسترا لارج|x ?large|extra large)(?=\s)/))) { out.f.size = 'XL'; n = n.replace(m[0], ' '); }
  else if ((m = n.match(/(?:مقاس|size|حجم)\s*(xxxl|xxl|xl|xs|s|m|l|small|medium|large|\d{2})(?=\s)/))) {
    out.f.size = /^\d/.test(m[1]) ? m[1] : SIZE_ALIASES[m[1]];
    n = n.replace(m[0], ' ');
  }

  const rt = n.match(RX.rating) || n.match(RX.rating2);
  if (rt) { out.f.min_rating = +rt[1]; n = n.replace(rt[0], ' '); }

  // Budget
  const budget = (rx, fn) => {
    const mm = n.match(rx);
    if (!mm) return false;
    fn(mm);
    n = n.replace(mm[0], ' ');
    return true;
  };
  const hadBudget =
    budget(RX.rangeA, (x) => { out.f.min_price = Math.min(+x[1], +x[2]); out.f.max_price = Math.max(+x[1], +x[2]); }) ||
    budget(RX.rangeB, (x) => { out.f.min_price = Math.min(+x[1], +x[2]); out.f.max_price = Math.max(+x[1], +x[2]); }) ||
    budget(RX.min, (x) => { out.f.min_price = +x[1]; out.f.max_price = null; }) ||
    budget(RX.max, (x) => { out.f.max_price = +x[1]; out.f.min_price = null; }) ||
    budget(RX.around, (x) => { out.f.min_price = Math.floor(+x[1] * 0.8); out.f.max_price = Math.ceil(+x[1] * 1.2); }) ||
    budget(RX.lone, (x) => { out.f.max_price = +x[1]; out.f.min_price = null; });
  out.intent.hasBudget = hadBudget;

  // Token pass: colors, ordinals, recipients, occasions, styles, gift, leftovers → query
  const rest = [];
  const toks = n.split(' ').filter(Boolean);
  for (const t of toks) {
    const keys = lexKeys(t);
    const color = keys.map(canonColor).find(Boolean);
    if (color && !out.f.color) { out.f.color = color; continue; }
    if (color) continue;
    const sz = keys.map((k) => (k.length > 3 ? SIZE_ALIASES[k] : undefined)).find(Boolean);
    if (sz && !out.f.size && /^(?:ميديوم|ميديم|لارج|سمول|xl|xxl|xs)$/.test(t)) { out.f.size = sz; continue; }
    const ord = keys.map((k) => ORDINALS[k]).find((v) => v !== undefined);
    if (ord !== undefined && shownCount) { out.ordinals.push(ord); continue; }
    const aud = keys.map((k) => RECIPIENT_MAP.get(k)).find(Boolean);
    if (aud) { out.f.audience = aud; out.recipient = true; continue; }
    if (/^(?:هدي|gift)/.test(t) || /^هدايا/.test(t)) { out.gift = true; continue; }
    const style = STYLE_STARTS.find(([, ws]) => keys.some((k) => ws.some((w) => k.startsWith(w))));
    if (style) { (out.f.styles ||= []).includes(style[0]) || out.f.styles.push(style[0]); continue; }
    const occ = OCCASION_STARTS.find(([, ws]) => keys.some((k) => ws.some((w) => k === w || (w.length > 3 && k.startsWith(w)))));
    if (occ && !out.f.occasion) { out.f.occasion = occ[0]; continue; }
    if (isStop(t) || /^\d+(\.\d+)?$/.test(t)) continue;
    rest.push(t);
  }
  out.f.query = rest.join(' ');
  out.hasQuery = rest.length > 0;
  return out;
}

const L2 = (lang) => (ar, en) => (lang === 'ar' ? ar : en);

export function demoReply({ message, state, lang, catalog }) {
  const T = L2(lang);
  const Lb = LABELS[lang];
  const money = (v) => `${num(v)} ${Lb.sar}`;
  const storeNames = Object.fromEntries(catalog.stores().map((s) => [s.id, { ar: s.name_ar, en: s.name_en }]));
  let st = { filters: {}, shown: [], seen: [], asked: false, ...(state || {}) };
  const p = parseMessage(message, st.shown.length);
  const n = norm(message);

  const chipsExamples = T(
    ['أريد هدية لأختي بمناسبة تخرجها، ميزانيتي 200 ريال، وتحب الأشياء الأنيقة', 'تيشيرت رسمي مقاس Medium أزرق بين 60 و80 ريال', 'سماعات لاسلكية', 'عطر رجالي'],
    ['A graduation gift for my sister, budget 200 SAR, she likes elegant things', 'Formal t-shirt size M, blue, between 60 and 80 SAR', 'wireless headphones', "men's perfume"]
  );
  const base = (extra) => ({ reply: '', productIds: [], compare: null, applied: [], relaxed: [], suggestions: [], state: st, ...extra });

  const filterKeys = ['min_rating', 'min_price', 'max_price', 'color', 'size', 'store', 'audience', 'occasion', 'styles'];
  const ownFilters = filterKeys.filter((k) => p.f[k] != null && !(Array.isArray(p.f[k]) && !p.f[k].length));
  const anyIntent = Object.entries(p.intent).some(([k, v]) => v && k !== 'hasBudget') || p.intent.hasBudget;
  const nothing = !p.hasQuery && !p.gift && !ownFilters.length && !anyIntent && !p.ordinals.length;

  if (p.intent.reset) st = { filters: {}, shown: [], seen: [], asked: false };
  if (RX.thanks.test(n)) return base({ state: st, reply: T('على الرحب والسعة! إن أردت تعديل البحث فأنا هنا.', "You're welcome! Tell me if you want to tweak the search.") });
  if (RX.help.test(n)) return base({ state: st, reply: T('أبحث لك في منتجات 5 متاجر تجريبية حسب الميزانية واللون والمقاس والمناسبة، وأقارن بين الخيارات. اكتب طلبك بحرّية، ثم عدّله بعبارات مثل «أرخص» أو «باللون الأسود» أو «من متجر ريف مودا» أو «قارن بين الأول والثاني».', 'I search 5 demo stores by budget, color, size and occasion, and compare options. Write your request freely, then refine it with phrases like "cheaper", "in black", "from Rayf Moda" or "compare the first and second".'), suggestions: chipsExamples });
  if (RX.greeting.test(n) && n.split(' ').length <= 3 && !p.gift) return base({ state: st, reply: T('أهلًا بك! أنا «دليل»، مساعد التسوق. أخبرني ماذا تريد أن تشتري أو لأي مناسبة تبحث عن هدية، وسأبحث لك في المتاجر.', "Hello! I'm Daleel, your shopping assistant. Tell me what you want to buy, or the occasion you need a gift for, and I'll search the stores."), suggestions: chipsExamples });

  // Compare
  if (p.intent.compare) {
    let ids = [];
    if (p.ordinals.length >= 2) ids = p.ordinals.map((i) => (i === -1 ? st.shown[st.shown.length - 1] : st.shown[i]));
    else if (st.shown.length >= 2) ids = st.shown.slice(0, 3);
    ids = [...new Set(ids.filter(Boolean))];
    if (ids.length < 2) return base({ reply: T('لا توجد منتجات كافية للمقارنة بعد. ابحث عن منتج أولًا، ثم قل «قارن بين الأول والثاني».', 'There are not enough products to compare yet. Search first, then say "compare the first and second".'), suggestions: chipsExamples });
    const c = catalog.compare(ids);
    return base({ productIds: [], compare: c.items.map((x) => x.id), reply: compareText(c, lang, T, money) });
  }

  // Details of a single product by ordinal
  if (p.ordinals.length && !p.hasQuery) {
    const idx = p.ordinals[0];
    const id = idx === -1 ? st.shown[st.shown.length - 1] : st.shown[idx];
    const pr = id && catalog.get(id);
    if (pr) {
      const colors = pr.colors.map((c) => Lb.colors[c]).join(T('، ', ', '));
      return base({
        productIds: [pr.id],
        reply: T(
          `«${title(pr, lang)}» من ${storeName(pr, lang)} بسعر ${money(pr.price)}، وتقييمه ${pr.rating} من ${pr.reviews} مراجعة. ${pr.desc_ar}${colors ? ` الألوان: ${colors}.` : ''}${pr.sizes.length ? ` المقاسات: ${pr.sizes.join('، ')}.` : ''} يمكنك فتحه في المتجر من الزر أسفل البطاقة.`,
          `"${title(pr, lang)}" from ${storeName(pr, lang)} costs ${money(pr.price)}, rated ${pr.rating} from ${pr.reviews} reviews. ${pr.desc_en}${colors ? ` Colors: ${colors}.` : ''}${pr.sizes.length ? ` Sizes: ${pr.sizes.join(', ')}.` : ''} Open it in the store with the button under the card.`
        ),
        suggestions: T(['قارن بينها', 'خيارات أرخص'], ['Compare them', 'Cheaper options']),
      });
    }
  }

  if (nothing) {
    return base({ reply: T('لم أفهم طلبك تمامًا. اذكر المنتج الذي تبحث عنه، أو المناسبة والميزانية، مثل الأمثلة التالية:', "I didn't quite get that. Mention the product you want, or the occasion and budget, like these examples:"), suggestions: chipsExamples });
  }

  // ---- Build the new filter set ----
  const prev = st.filters || {};
  const pendingClarify = st.asked && prev.gift && !st.shown.length;
  const refinesOnly = !p.hasQuery && !(p.gift && !pendingClarify);
  const shortQuery = p.f.query.split(' ').filter(Boolean).length <= 2;
  let f;
  if (refinesOnly || pendingClarify) {
    f = { ...prev };
    if (p.hasQuery) f.query = [prev.query, p.f.query].filter(Boolean).join(' ');
  } else {
    // New topic. Keep the gift context only for a short follow-up like "what about a bag?".
    f = { query: p.f.query };
    if (prev.gift && shortQuery && !p.gift && !ownFilters.length) {
      for (const k of ['audience', 'occasion', 'styles', 'gift', 'max_price', 'min_price']) if (prev[k] != null) f[k] = prev[k];
    }
    st.seen = [];
    st.asked = false;
  }
  for (const [k, v] of Object.entries(p.f)) {
    if (k === 'query') continue;
    if (k === 'styles') f.styles = [...new Set([...(f.styles || []), ...v])];
    else if (v !== undefined) f[k] = v;
  }
  if (p.intent.clearStore) f.store = null;
  if (p.gift) f.gift = true;
  f.limit = 6;

  // Clarifying question for vague gift requests (asked once)
  if (f.gift && !f.query && f.max_price == null && !f.audience && !f.occasion && !st.asked && !p.intent.more) {
    st = { ...st, filters: f, asked: true };
    return base({
      state: st,
      reply: T('بكل سرور! لأقترح عليك هدية مناسبة: ما ميزانيتك تقريبًا، ولمن الهدية (أو بأي مناسبة)؟', 'Happy to help! To suggest a fitting gift: roughly what is your budget, and who is it for (or what is the occasion)?'),
      suggestions: T(['حتى 100 ريال لأمي', 'حدود 200 ريال لأختي', 'حتى 300 ريال لزميل'], ['Up to 100 SAR for my mother', 'Around 200 SAR for my sister', 'Up to 300 SAR for a colleague']),
    });
  }

  // Intent-driven adjustments relative to what was shown
  const shownProducts = st.shown.map((id) => catalog.get(id)).filter(Boolean);
  const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
  f.sort = 'relevance';
  if (p.intent.cheaper) {
    f.sort = 'price_asc';
    const m = median(shownProducts.map((x) => x.price));
    if (!p.intent.hasBudget && m != null) { f.max_price = Math.max(1, m - 1); f.min_price = null; }
  }
  if (p.intent.pricier) {
    f.sort = 'price_desc';
    const m = median(shownProducts.map((x) => x.price));
    if (!p.intent.hasBudget && m != null) { f.min_price = m + 1; f.max_price = null; }
  }
  if (p.intent.topRated) f.sort = 'rating';
  f.exclude_ids = p.intent.more ? st.seen : [];

  const res = catalog.search(f);
  const clean = res.filters;
  const items = res.items;
  const applied = appliedLabels(clean, lang, storeNames);
  const ids = items.map((x) => x.id);
  st = { filters: { ...f, exclude_ids: undefined }, shown: ids.length ? ids : st.shown, seen: [...new Set([...(st.seen || []), ...ids])].slice(-40), asked: st.asked };

  if (!items.length) {
    return base({
      state: st,
      applied,
      reply: res.exhausted
        ? T('هذه كل الخيارات المتاحة لهذا الطلب في الكتالوج التجريبي. جرّب تعديل الميزانية أو اللون أو المتجر.', 'That is every option available for this request in the demo catalogue. Try adjusting the budget, color or store.')
        : T('لم أجد منتجات مناسبة لهذا الطلب في الكتالوج التجريبي. جرّب كلمات أخرى، مثل: عطر، حقيبة، سماعات، تيشيرت، ساعة، هدية.', 'I could not find matching products in the demo catalogue. Try other words such as perfume, bag, headphones, t-shirt, watch, or gift.'),
      suggestions: chipsExamples,
    });
  }

  const relaxedTxt = res.relaxed.map((k) => Lb.relaxed[k]).join(T('، ', ', '));
  const cheapest = items.reduce((a, b) => (b.price < a.price ? b : a));
  const best = items.reduce((a, b) => (b.rating > a.rating ? b : a));
  let head;
  if (res.relaxed.length) head = T(`لم أجد تطابقًا كاملًا لكل شروطك، لذلك خفّفت: ${relaxedTxt}. هذه أقرب الخيارات:`, `I found no exact match for all your criteria, so I relaxed: ${relaxedTxt}. Here are the closest options:`);
  else if (p.intent.more) head = T('هذه خيارات إضافية:', 'Here are more options:');
  else if (p.intent.cheaper) head = T('هذه خيارات أرخص:', 'Here are cheaper options:');
  else head = items.length === 1 ? T('وجدت خيارًا واحدًا يطابق طلبك:', 'I found one option that matches your request:') : T(`وجدت ${items.length} خيارات تطابق طلبك:`, `I found ${items.length} options that match your request:`);
  const understood = applied.length ? T(`فهمت أنك تبحث عن: ${applied.join('، ')}.\n`, `I understood you are looking for: ${applied.join(', ')}.\n`) : '';
  head = understood + head;
  const tail = items.length > 1
    ? T(`\nالأرخص: «${title(cheapest, lang)}» (${money(cheapest.price)}). الأعلى تقييمًا: «${title(best, lang)}» (${best.rating}).`, `\nCheapest: "${title(cheapest, lang)}" (${money(cheapest.price)}). Best rated: "${title(best, lang)}" (${best.rating}).`)
    : '';
  return base({
    state: st,
    productIds: ids,
    applied,
    relaxed: res.relaxed,
    reply: head + tail,
    suggestions: T(['خيارات أرخص', 'الأعلى تقييمًا', 'قارن بينها', 'أرني المزيد'], ['Cheaper options', 'Best rated', 'Compare them', 'Show me more']),
  });
}

export function compareText(c, lang, T, money) {
  const byId = Object.fromEntries(c.items.map((x) => [x.id, x]));
  const i = c.insights;
  const nm = (x) => `«${title(x, lang)}»`;
  const lines = [T(`قارنت بين ${c.items.length} منتجات:`, `Comparing ${c.items.length} products:`)];
  const cheap = byId[i.cheapest_id], top = byId[i.best_rated_id], exp = byId[i.most_expensive_id];
  lines.push(T(`• الأرخص: ${nm(cheap)} من ${storeName(cheap, lang)} بسعر ${money(cheap.price)}.`, `• Cheapest: ${nm(cheap)} from ${storeName(cheap, lang)} at ${money(cheap.price)}.`));
  if (exp.id !== cheap.id) lines.push(T(`• الأغلى: ${nm(exp)} (${money(exp.price)})، أي بفارق ${money(i.price_gap)}.`, `• Most expensive: ${nm(exp)} (${money(exp.price)}), a gap of ${money(i.price_gap)}.`));
  lines.push(T(`• الأعلى تقييمًا: ${nm(top)} (${top.rating} من ${top.reviews} مراجعة).`, `• Best rated: ${nm(top)} (${top.rating} from ${top.reviews} reviews).`));
  if (cheap.id === top.id) lines.push(T('• الخيار الأرخص هو أيضًا الأعلى تقييمًا، فهو الأفضل قيمةً هنا.', '• The cheapest is also the best rated, so it is the best value here.'));
  lines.push(T('التفاصيل في جدول المقارنة أدناه.', 'Details are in the comparison table below.'));
  return lines.join('\n');
}
