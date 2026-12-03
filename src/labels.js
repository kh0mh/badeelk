// Localised labels used in server-generated text (applied filters, demo replies, tool output).
export const LABELS = {
  ar: {
    colors: { black: 'أسود', white: 'أبيض', blue: 'أزرق', navy: 'كحلي', gray: 'رمادي', beige: 'بيج', green: 'أخضر', red: 'أحمر', brown: 'بني', pink: 'وردي', gold: 'ذهبي', silver: 'فضي', burgundy: 'عنابي' },
    audience: { women: 'نسائي', men: 'رجالي', kids: 'أطفال', unisex: 'للجنسين' },
    occasions: { graduation: 'تخرج', birthday: 'عيد ميلاد', wedding: 'زواج', eid: 'عيد', ramadan: 'رمضان', housewarming: 'منزل جديد', anniversary: 'ذكرى سنوية' },
    styles: { elegant: 'أنيق', casual: 'كاجوال', sporty: 'رياضي', modern: 'عصري', classic: 'كلاسيكي', minimal: 'بسيط', luxury: 'فاخر' },
    categories: { fashion: 'أزياء', accessories: 'إكسسوارات', electronics: 'إلكترونيات', home: 'المنزل', beauty: 'جمال وعطور', gifts: 'هدايا' },
    relaxed: { style: 'الأسلوب', occasion: 'المناسبة', gift: 'شرط الهدية', keywords: 'بعض الكلمات', color: 'اللون', size: 'المقاس', rating: 'حد التقييم (خفّفته قليلًا)', budget: 'الميزانية (وسّعتها بنحو 50%)', store: 'المتجر', audience: 'الفئة', category: 'التصنيف' },
    sar: 'ر.س', gift: 'هدية', store: 'المتجر', size: 'المقاس', color: 'اللون', price: 'السعر',
  },
  en: {
    colors: { black: 'Black', white: 'White', blue: 'Blue', navy: 'Navy', gray: 'Gray', beige: 'Beige', green: 'Green', red: 'Red', brown: 'Brown', pink: 'Pink', gold: 'Gold', silver: 'Silver', burgundy: 'Burgundy' },
    audience: { women: "Women's", men: "Men's", kids: 'Kids', unisex: 'Unisex' },
    occasions: { graduation: 'Graduation', birthday: 'Birthday', wedding: 'Wedding', eid: 'Eid', ramadan: 'Ramadan', housewarming: 'Housewarming', anniversary: 'Anniversary' },
    styles: { elegant: 'Elegant', casual: 'Casual', sporty: 'Sporty', modern: 'Modern', classic: 'Classic', minimal: 'Minimal', luxury: 'Luxury' },
    categories: { fashion: 'Fashion', accessories: 'Accessories', electronics: 'Electronics', home: 'Home', beauty: 'Beauty & perfume', gifts: 'Gifts' },
    relaxed: { style: 'style', occasion: 'occasion', gift: 'gift requirement', keywords: 'some keywords', color: 'color', size: 'size', rating: 'minimum rating (lowered slightly)', budget: 'budget (widened by ~50%)', store: 'store', audience: 'audience', category: 'category' },
    sar: 'SAR', gift: 'Gift', store: 'Store', size: 'Size', color: 'Color', price: 'Price',
  },
};

export const num = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)));
export const storeName = (p, lang) => (lang === 'ar' ? p.store.name_ar : p.store.name_en);
export const title = (p, lang) => (lang === 'ar' ? p.title_ar : p.title_en);

/** Human-readable list of the filters that were applied, for the "what I understood" line. */
export function appliedLabels(f, lang, storeNameById = {}) {
  const L = LABELS[lang];
  const out = [];
  if (f.gift) out.push(L.gift);
  if (f.query) out.push(`«${f.query}»`);
  if (f.audience && f.audience !== 'unisex') out.push(L.audience[f.audience]);
  if (f.occasion) out.push(L.occasions[f.occasion]);
  for (const s of f.styles || []) out.push(L.styles[s]);
  if (f.min_price != null && f.max_price != null) out.push(`${num(f.min_price)}–${num(f.max_price)} ${L.sar}`);
  else if (f.max_price != null) out.push(`${lang === 'ar' ? 'حتى' : 'up to'} ${num(f.max_price)} ${L.sar}`);
  else if (f.min_price != null) out.push(`${lang === 'ar' ? 'من' : 'from'} ${num(f.min_price)} ${L.sar}`);
  if (f.min_rating != null) out.push(`★ ${lang === 'ar' ? 'من' : '≥'} ${num(f.min_rating)}`);
  if (f.color) out.push(`${L.color}: ${L.colors[f.color]}`);
  if (f.size) out.push(`${L.size}: ${f.size}`);
  if (f.store) out.push(`${L.store}: ${storeNameById[f.store]?.[lang] || f.store}`);
  if (f.category) out.push(L.categories[f.category]);
  return out;
}
