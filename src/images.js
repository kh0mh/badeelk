// Greyscale SVG placeholders (no external images, no copyright issues).
const ICONS = {
  shirt: 'M30 20 L15 30 L22 45 L32 40 L32 80 L68 80 L68 40 L78 45 L85 30 L70 20 Q50 32 30 20 Z',
  pants: 'M30 14 H70 L74 86 H54 L50 40 L46 86 H26 Z',
  dress: 'M42 14 H58 L62 40 L74 86 H26 L38 40 Z',
  bag: 'M25 38 H75 L80 82 H20 Z M38 38 V30 A12 12 0 0 1 62 30 V38',
  watch: 'M40 14 H60 L62 28 H38 Z M38 72 H62 L60 86 H40 Z M28 50 A22 22 0 1 0 72 50 A22 22 0 1 0 28 50 M50 50 V38 M50 50 L58 55',
  headphones: 'M20 60 V50 A30 30 0 0 1 80 50 V60 M20 58 H30 V78 H20 Z M70 58 H80 V78 H70 Z',
  phone: 'M36 12 H64 A4 4 0 0 1 68 16 V84 A4 4 0 0 1 64 88 H36 A4 4 0 0 1 32 84 V16 A4 4 0 0 1 36 12 Z M44 80 H56',
  laptop: 'M22 30 H78 V64 H22 Z M12 72 H88 L82 64 H18 Z',
  lamp: 'M35 30 L65 30 L72 56 H28 Z M50 56 V80 M38 82 H62',
  cup: 'M28 34 H64 V62 A14 14 0 0 1 50 76 H42 A14 14 0 0 1 28 62 Z M64 40 H72 A8 8 0 0 1 72 56 H64',
  perfume: 'M38 44 H62 V84 H38 Z M44 44 V34 H56 V44 M42 22 H58 V34 H42 Z',
  gift: 'M20 42 H80 V54 H20 Z M26 54 V84 H74 V54 M50 42 V84 M50 42 C38 42 30 24 40 22 C48 21 50 34 50 42 C50 34 52 21 60 22 C70 24 62 42 50 42',
  notebook: 'M28 14 H72 V86 H28 Z M38 14 V86 M46 30 H62 M46 42 H62',
  shoe: 'M14 62 L14 46 L34 44 L44 56 L74 58 Q88 60 88 70 V72 H14 Z',
  candle: 'M38 46 H62 V84 H38 Z M50 46 V38 M50 38 C44 32 50 24 50 20 C56 26 56 32 50 38',
  speaker: 'M30 14 H70 V86 H30 Z M58 34 A8 8 0 1 0 42 34 A8 8 0 1 0 58 34 M64 64 A14 14 0 1 0 36 64 A14 14 0 1 0 64 64',
  sunglasses: 'M18 52 A14 14 0 1 0 46 52 A14 14 0 1 0 18 52 M54 52 A14 14 0 1 0 82 52 A14 14 0 1 0 54 52 M46 50 Q50 46 54 50 M18 50 L10 40 M82 50 L90 40',
  pen: 'M62 16 L78 32 L38 72 L20 80 L28 62 Z M54 24 L70 40',
  wallet: 'M18 30 H82 V78 H18 Z M18 42 H82 M62 56 H82 V66 H62 Z',
  charger: 'M36 40 H64 V70 H36 Z M44 40 V28 M56 40 V28 M50 70 V86',
  camera: 'M14 34 H30 L36 26 H64 L70 34 H86 V78 H14 Z M64 56 A14 14 0 1 0 36 56 A14 14 0 1 0 64 56',
  vase: 'M42 20 H58 L56 34 Q72 46 70 66 Q68 84 50 86 Q32 84 30 66 Q28 46 44 34 Z',
  bottle: 'M42 14 H58 V24 H42 Z M38 24 H62 V84 H38 Z',
  plant: 'M50 60 V36 M50 48 Q30 44 30 28 Q46 28 50 48 M50 44 Q70 40 70 24 Q54 24 50 44 M36 60 H64 L60 84 H40 Z',
  frame: 'M18 22 H82 V78 H18 Z M28 32 H72 V68 H28 Z',
  scarf: 'M20 30 Q35 20 50 30 T80 30 V44 Q65 54 50 44 T20 44 Z M62 44 V82 H72 V50',
  necklace: 'M24 22 Q50 80 76 22 M56 70 A6 6 0 1 0 44 70 A6 6 0 1 0 56 70',
  cap: 'M18 60 Q18 28 50 28 Q82 28 82 60 Z M82 60 H94',
};

export function productSvg(id, iconKey) {
  const d = ICONS[iconKey] || ICONS.gift;
  const bg = ['#f5f5f5', '#efefef', '#eaeaea'][id % 3];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img" aria-hidden="true">
<rect width="400" height="300" fill="${bg}"/>
<circle cx="200" cy="150" r="92" fill="#fff"/>
<g transform="translate(130 80) scale(1.4)" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>
</svg>`;
}
