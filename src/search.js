import { norm, contentStems } from './text.js';

export const CATEGORIES = ['fashion', 'accessories', 'electronics', 'home', 'beauty', 'gifts'];
export const OCCASIONS = ['graduation', 'birthday', 'wedding', 'eid', 'ramadan', 'housewarming', 'anniversary'];
export const STYLES = ['elegant', 'casual', 'sporty', 'modern', 'classic', 'minimal', 'luxury'];
export const AUDIENCES = ['women', 'men', 'kids', 'unisex'];
export const COLORS = ['black', 'white', 'blue', 'navy', 'gray', 'beige', 'green', 'red', 'brown', 'pink', 'gold', 'silver', 'burgundy'];
export const SORTS = ['relevance', 'price_asc', 'price_desc', 'rating'];

// "blue" also matches navy items; every other color matches itself.
const COLOR_FAMILY = { blue: ['blue', 'navy'] };

export const COLOR_ALIASES = {
  ازرق: 'blue', زرقاء: 'blue', blue: 'blue', كحلي: 'navy', navy: 'navy',
  اسود: 'black', سوداء: 'black', black: 'black', ابيض: 'white', بيضاء: 'white', white: 'white',
  رمادي: 'gray', gray: 'gray', grey: 'gray', بيج: 'beige', beige: 'beige',
  اخضر: 'green', خضراء: 'green', green: 'green', زيتي: 'green',
  احمر: 'red', حمراء: 'red', red: 'red', بني: 'brown', brown: 'brown',
  وردي: 'pink', زهري: 'pink', pink: 'pink', ذهبي: 'gold', gold: 'gold', golden: 'gold',
  فضي: 'silver', silver: 'silver', عنابي: 'burgundy', burgundy: 'burgundy',
};

export const SIZE_ALIASES = {
  xs: 'XS', s: 'S', small: 'S', سمول: 'S', m: 'M', medium: 'M', ميديوم: 'M', ميديم: 'M',
  l: 'L', large: 'L', لارج: 'L', xl: 'XL', xxl: 'XXL', '2xl': 'XXL', xxxl: 'XXXL', '3xl': 'XXXL',
};

export const STORE_ALIASES = [
  ['nibras', /(?:^|\s)(?:نبراس(?: تك)?|nibras(?: tech)?)(?=\s|$)/],
  ['anaqa', /(?:^|\s)(?:دار (?:ال)?اناقه|dar al[- ]?anaqa|anaqa)(?=\s|$)/],
  ['rayf', /(?:^|\s)(?:ريف(?: مودا)?|rayf(?: moda)?)(?=\s|$)/],
  ['waha', /(?:^|\s)(?:واحه(?: البيت)?|waha(?: home)?)(?=\s|$)/],
  ['lamsa', /(?:^|\s)(?:لمسه(?: عطر)?|lamsa(?: scent)?)(?=\s|$)/],
];

export function canonColor(v) {
  if (!v) return null;
  const t = norm(v).replace(/^(?:ال|لون )/, '');
  return COLOR_ALIASES[t] || (COLORS.includes(t) ? t : null);
}
export function canonSize(v) {
  if (v == null || v === '') return null;
  const t = norm(String(v)).replace(/\s+/g, '');
  if (/^\d{2}$/.test(t)) return t;
  return SIZE_ALIASES[t] || null;
}
export function resolveStore(v) {
  if (!v) return null;
  const t = ' ' + norm(v);
  for (const [id, re] of STORE_ALIASES) if (re.test(t) || t.trim() === id) return id;
  return null;
}

const asNum = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Number(v)));
const pick = (v, list) => (list.includes(v) ? v : null);

export function cleanFilters(raw = {}) {
  const f = {
    query: String(raw.query ?? '').slice(0, 120),
    category: pick(raw.category, CATEGORIES),
    min_price: asNum(raw.min_price),
    max_price: asNum(raw.max_price),
    min_rating: (() => { const r = asNum(raw.min_rating); return r == null || r === 0 ? null : Math.min(5, r); })(),
    color: canonColor(raw.color),
    size: canonSize(raw.size),
    store: resolveStore(raw.store),
    audience: pick(raw.audience, AUDIENCES),
    occasion: pick(raw.occasion, OCCASIONS),
    styles: [].concat(raw.styles ?? raw.style ?? []).map((s) => pick(s, STYLES)).filter(Boolean).slice(0, 3),
    gift: raw.gift === true || raw.gift === 'true' ? true : null,
    sort: pick(raw.sort, SORTS) || 'relevance',
    limit: Math.min(8, Math.max(1, parseInt(raw.limit, 10) || 6)),
    exclude_ids: [].concat(raw.exclude_ids ?? []).map((n) => parseInt(n, 10)).filter(Number.isInteger).slice(0, 60),
  };
  if (f.min_price != null && f.max_price != null && f.min_price > f.max_price) [f.min_price, f.max_price] = [f.max_price, f.min_price];
  return f;
}

const HARD_SQL = `
SELECT p.*, s.name_ar AS store_name_ar, s.name_en AS store_name_en
FROM products p JOIN stores s ON s.id = p.store_id
WHERE p.in_stock = 1
  AND (@min IS NULL OR p.price >= @min)
  AND (@max IS NULL OR p.price <= @max)
  AND (@minr IS NULL OR p.rating >= @minr)
  AND (@store IS NULL OR p.store_id = @store)
  AND (@category IS NULL OR p.category = @category)
  AND (@colors IS NULL OR EXISTS (SELECT 1 FROM json_each(p.colors) WHERE value IN (SELECT value FROM json_each(@colors))))
  AND (@size IS NULL OR EXISTS (SELECT 1 FROM json_each(p.sizes) WHERE value = @size))
  AND (@audience IS NULL OR p.audience IN (@audience, 'unisex'))
  AND (@gift IS NULL OR p.gift_ok = 1)`;

const CATEGORY_WORDS = {
  fashion: 'fashion ازياء ملابس لبس', accessories: 'accessories اكسسوارات اكسسوار',
  electronics: 'electronics الكترونيات اجهزه تقنيه', home: 'home منزل بيت ديكور مطبخ',
  beauty: 'beauty جمال عنايه تجميل', gifts: 'gifts gift هدايا هديه',
};
const AUDIENCE_WORDS = { women: 'women نسائي نساء حريمي بنات', men: 'men رجالي رجال شباب', kids: 'kids اطفال', unisex: '' };
const OCCASION_WORDS = {
  graduation: 'تخرج graduation', birthday: 'ميلاد birthday', wedding: 'زواج زفاف wedding', eid: 'عيد eid',
  ramadan: 'رمضان ramadan', housewarming: 'منزل جديد housewarming', anniversary: 'ذكري anniversary',
};

export function createCatalog(db) {
  const stmt = db.prepare(HARD_SQL);
  const rows = db.prepare('SELECT p.*, s.name_ar AS store_name_ar, s.name_en AS store_name_en FROM products p JOIN stores s ON s.id = p.store_id').all();
  const byId = new Map(rows.map((r) => [r.id, r]));
  const index = new Map();
  for (const r of rows) {
    const occ = JSON.parse(r.occasions);
    const kwText = [r.keywords, CATEGORY_WORDS[r.category], AUDIENCE_WORDS[r.audience], ...occ.map((o) => OCCASION_WORDS[o])].join(' ');
    index.set(r.id, {
      title: new Set(contentStems(`${r.title_ar} ${r.title_en}`)),
      kw: new Set(contentStems(kwText)),
      desc: new Set(contentStems(`${r.desc_ar} ${r.desc_en}`)),
      flat: norm(`${r.title_ar} ${r.title_en} ${kwText}`),
      styles: JSON.parse(r.styles),
      occasions: occ,
    });
  }

  function matchScore(id, q, useDesc) {
    const direct = matchOne(id, q, useDesc);
    // attached conjunction: "وساعات" = "و" + "ساعات"
    if (!direct && q.length > 3 && q.startsWith('و')) return matchOne(id, q.slice(1), useDesc);
    return direct;
  }

  function matchOne(id, q, useDesc) {
    const ix = index.get(id);
    if (ix.title.has(q)) return 4;
    if (ix.kw.has(q)) return 3;
    if (q.length >= 4 && ix.flat.includes(q)) return 2;
    if (useDesc && ix.desc.has(q)) return 1.5;
    return 0;
  }

  // Description-only matches are noise ("24 ساعة" in a bottle ad) so they are used only
  // when nothing matches on title/keywords.
  function runOnce(f, opts = {}) {
    const first = runPass(f, opts, false);
    if (first.all > 0 || !contentStems(f.query).length) return first;
    return runPass(f, opts, true);
  }

  function runPass(f, { anyToken = false }, useDesc) {
    const fam = f.color ? COLOR_FAMILY[f.color] || [f.color] : null;
    const cand = stmt.all({
      min: f.min_price, max: f.max_price, minr: f.min_rating, store: f.store, category: f.category,
      colors: fam ? JSON.stringify(fam) : null, size: f.size, audience: f.audience, gift: f.gift ? 1 : null,
    });
    const qs = contentStems(f.query);
    const need = qs.length ? (anyToken ? 1 : Math.ceil(qs.length * 0.6 - 1e-9)) : 0;
    const exclude = new Set(f.exclude_ids);
    const scored = [];
    for (const r of cand) {
      let s = 0;
      let matched = 0;
      for (const q of qs) {
        const m = matchScore(r.id, q, useDesc);
        if (m) { matched++; s += m; }
      }
      if (matched < need) continue;
      const ix = index.get(r.id);
      for (const st of f.styles) if (ix.styles.includes(st)) s += 2;
      if (f.occasion && ix.occasions.includes(f.occasion)) s += 3;
      if (f.audience && r.audience === f.audience) s += 1;
      s += (r.rating - 3.5) * 0.8 + Math.log10(r.reviews + 1) * 0.3 + (r.old_price ? 0.3 : 0);
      scored.push({ r, s, excluded: exclude.has(r.id) });
    }
    const cmp = {
      relevance: (a, b) => b.s - a.s || b.r.rating - a.r.rating || a.r.price - b.r.price,
      price_asc: (a, b) => a.r.price - b.r.price || b.s - a.s,
      price_desc: (a, b) => b.r.price - a.r.price || b.s - a.s,
      rating: (a, b) => b.r.rating - a.r.rating || b.r.reviews - a.r.reviews,
    }[f.sort];
    scored.sort(cmp);
    return { all: scored.length, items: scored.filter((x) => !x.excluded).slice(0, f.limit).map((x) => x.r) };
  }

  /** Strict search, then progressively relax one constraint at a time (and report which). */
  function search(rawFilters) {
    const f = cleanFilters(rawFilters);
    let res = runOnce(f);
    if (res.items.length) return { filters: f, items: res.items.map(toPublic), total: res.all, relaxed: [], exhausted: false };
    if (res.all > 0) return { filters: f, items: [], total: res.all, relaxed: [], exhausted: true }; // only exclusions removed everything

    const g = structuredClone(f);
    let anyToken = false;
    const relaxed = [];
    const steps = [
      ['style', () => g.styles.length && ((g.styles = []), true)],
      ['occasion', () => g.occasion && ((g.occasion = null), true)],
      ['gift', () => g.gift && ((g.gift = null), true)],
      ['keywords', () => contentStems(g.query).length > 1 && ((anyToken = true), true)],
      ['color', () => g.color && ((g.color = null), true)],
      ['size', () => g.size && ((g.size = null), true)],
      ['rating', () => g.min_rating && ((g.min_rating = Math.max(0, +(g.min_rating - 0.3).toFixed(1))), true)],
      ['budget', () => {
        if (g.max_price == null && g.min_price == null) return false;
        if (g.max_price != null) g.max_price = Math.ceil(g.max_price * 1.5);
        if (g.min_price != null) g.min_price = Math.floor(g.min_price * 0.6);
        return true;
      }],
      ['store', () => g.store && ((g.store = null), true)],
      ['audience', () => g.audience && ((g.audience = null), true)],
      ['category', () => g.category && ((g.category = null), true)],
    ];
    for (const [name, apply] of steps) {
      if (!apply()) continue;
      relaxed.push(name);
      res = runOnce(g, { anyToken });
      if (res.items.length) return { filters: f, items: res.items.map(toPublic), total: res.all, relaxed, exhausted: false };
      if (res.all > 0) break;
    }
    return { filters: f, items: [], total: 0, relaxed, exhausted: false };
  }

  function get(id) {
    const r = byId.get(Number(id));
    return r ? toPublic(r) : null;
  }

  function compare(ids) {
    const items = [...new Set(ids.map(Number))].map(get).filter(Boolean).slice(0, 4);
    if (items.length < 2) return { items, insights: null };
    const by = (fn) => items.reduce((a, b) => (fn(b) < fn(a) ? b : a));
    const cheapest = by((p) => p.price);
    const priciest = by((p) => -p.price);
    const bestRated = by((p) => -(p.rating * 1000 + p.reviews / 1000));
    const mostReviewed = by((p) => -p.reviews);
    const allSameStore = items.every((p) => p.store.id === items[0].store.id);
    return {
      items,
      insights: {
        cheapest_id: cheapest.id,
        most_expensive_id: priciest.id,
        best_rated_id: bestRated.id,
        most_reviewed_id: mostReviewed.id,
        price_gap: +(priciest.price - cheapest.price).toFixed(2),
        same_store: allSameStore,
      },
    };
  }

  const storeList = db.prepare('SELECT * FROM stores ORDER BY id').all();
  return { search, get, compare, stores: () => storeList, count: () => rows.length };
}

export function toPublic(r) {
  return {
    id: r.id,
    store: { id: r.store_id, name_ar: r.store_name_ar, name_en: r.store_name_en },
    category: r.category,
    icon: r.icon,
    title_ar: r.title_ar,
    title_en: r.title_en,
    desc_ar: r.desc_ar,
    desc_en: r.desc_en,
    price: r.price,
    old_price: r.old_price,
    rating: r.rating,
    reviews: r.reviews,
    colors: JSON.parse(r.colors),
    sizes: JSON.parse(r.sizes),
    audience: r.audience,
    occasions: JSON.parse(r.occasions),
    styles: JSON.parse(r.styles),
    currency: 'SAR',
    url: `/p/${r.id}`,
    image: `/img/${r.id}.svg`,
  };
}
