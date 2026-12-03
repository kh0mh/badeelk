// Arabic/English text normalisation shared by the search index, the demo parser and the API.

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function norm(input) {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // tashkeel + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/(\d)[,٬،](?=\d{3}\b)/g, '$1') // 1,200 -> 1200
    .replace(/٫/g, '.')
    .replace(/(\d)([؀-ۿ])/g, '$1 $2') // 200ريال -> 200 ريال
    .replace(/([؀-ۿ])(\d)/g, '$1 $2') // و80 -> و 80
    .replace(/[؛؟،;:!?()"'«»\[\]{}•·|/\\]/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // keep decimal points only
    .replace(/\s+/g, ' ')
    .trim();
}

export function stem(t) {
  if (/^[a-z0-9]+$/.test(t)) {
    if (t.length > 4 && /(ches|shes|xes|sses)$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
    return t;
  }
  let w = t;
  for (const p of ['وال', 'بال', 'كال', 'فال', 'لل', 'ال']) {
    if (w.startsWith(p) && w.length - p.length >= 3) {
      w = w.slice(p.length);
      break;
    }
  }
  if (w.length >= 5 && w.endsWith('ات')) w = w.slice(0, -2);
  else if (w.length >= 4 && w.endsWith('ه')) w = w.slice(0, -1);
  return w;
}

export const STOPWORDS = new Set(
  (
    // Arabic (normalised)
    'اريد ابي ابغي ابغا ابحث ابحثي عن لي لو سمحت ممكن هل انا عندي محتاج محتاجه احتاج يكون تكون كان مع او و في من الي علي هذا هذه ذلك بس جدا شوي شيء شي اشياء حاجه حاجات نوع انواع مناسب مناسبه ' +
      'بين حدود بحدود تقريبا حوالي ريال ريالا ريالات ر س سعودي سعوديه ميزانيتي ميزانيه سعر بسعر اسعار دون تحت حتي متجر محل موقع لون باللون اللون مقاس بمقاس حجم ارني اعرض اعرضي اظهر وريني ورني لا ما ايضا كمان لكن بدل بدلا يعني ' +
      'تحب يحب احب تفضل يفضل تبي يبي ' +
      // English
      'i want need looking look for a an the to of in on with and or me my show find search please some something budget under below above over around about between sar sr riyal riyals price priced that is are can you get buy new one it store shop color colour size like likes love loves prefer from at by be just also'
  ).split(' ')
);

export function tokens(s) {
  return norm(s).split(' ').filter(Boolean);
}

export function contentStems(s) {
  return tokens(s)
    .filter((t) => !STOPWORDS.has(t) && !/^\d+(\.\d+)?$/.test(t))
    .map(stem)
    .filter((t) => t.length > 1);
}
