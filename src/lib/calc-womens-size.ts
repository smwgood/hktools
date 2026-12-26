import { buildResultShareText } from './share';

export type WomensMode = 'tops' | 'pants' | 'shoes';
export type WomensSystem = 'alpha' | 'uk' | 'us' | 'eu' | 'jp' | 'kr';

export interface WomensClothingRow {
  alpha: string;
  hk: string;
  uk: string;
  us: string;
  eu: string;
  jp: string;
  kr: string; // e.g. '44', '55', '66', '77', '88'
  waistInch: string;
  bustMin: number;
  bustMax: number;
  waistMin: number;
  waistMax: number;
  hipMin: number;
  hipMax: number;
}

export interface WomensShoeRow {
  footCm: number;
  us: number;
  uk: number;
  eu: string;
  jpCm: number;
  krMm: number;
}

/**
 * Verified women's international sizing reference tables.
 * Sources (audited 2026-12):
 * - Clothing sizes (US/UK/EU/JP/KR 44/55/66/77/88): https://en.wikipedia.org/wiki/Clothing_sizes
 * - Shoe size (ISO/TS 19407 / Mondopoint): https://en.wikipedia.org/wiki/Shoe_size
 * Note: Individual brands vary in cut and vanity sizing; always confirm with the seller's chart.
 */
export const WOMENS_CLOTHING_TABLE: readonly WomensClothingRow[] = [
  {
    alpha: 'XXS',
    hk: 'XXS',
    uk: '4',
    us: '0',
    eu: '30–32',
    jp: '3–5',
    kr: '44',
    waistInch: 'W23–24',
    bustMin: 76,
    bustMax: 80,
    waistMin: 58,
    waistMax: 61,
    hipMin: 83,
    hipMax: 87,
  },
  {
    alpha: 'XS',
    hk: 'XS',
    uk: '6',
    us: '2',
    eu: '34',
    jp: '7',
    kr: '44–55',
    waistInch: 'W24–25',
    bustMin: 81,
    bustMax: 84,
    waistMin: 62,
    waistMax: 65,
    hipMin: 88,
    hipMax: 91,
  },
  {
    alpha: 'S',
    hk: 'S',
    uk: '8–10',
    us: '4–6',
    eu: '36',
    jp: '9',
    kr: '55',
    waistInch: 'W26–27',
    bustMin: 85,
    bustMax: 88,
    waistMin: 66,
    waistMax: 69,
    hipMin: 92,
    hipMax: 95,
  },
  {
    alpha: 'M',
    hk: 'M',
    uk: '12',
    us: '8',
    eu: '38–40',
    jp: '11–13',
    kr: '66',
    waistInch: 'W28–29',
    bustMin: 89,
    bustMax: 94,
    waistMin: 70,
    waistMax: 74,
    hipMin: 96,
    hipMax: 100,
  },
  {
    alpha: 'L',
    hk: 'L',
    uk: '14–16',
    us: '10–12',
    eu: '42',
    jp: '15',
    kr: '77',
    waistInch: 'W30–31',
    bustMin: 95,
    bustMax: 100,
    waistMin: 75,
    waistMax: 80,
    hipMin: 101,
    hipMax: 106,
  },
  {
    alpha: 'XL',
    hk: 'XL',
    uk: '18',
    us: '14–16',
    eu: '44–46',
    jp: '17–19',
    kr: '88',
    waistInch: 'W32–34',
    bustMin: 101,
    bustMax: 108,
    waistMin: 81,
    waistMax: 88,
    hipMin: 107,
    hipMax: 114,
  },
] as const;

export const WOMENS_SHOES_TABLE: readonly WomensShoeRow[] = [
  { footCm: 21.5, us: 4.5, uk: 2.5, eu: '35', jpCm: 21.5, krMm: 215 },
  { footCm: 22.0, us: 5, uk: 3, eu: '36', jpCm: 22.0, krMm: 220 },
  { footCm: 22.5, us: 5.5, uk: 3.5, eu: '36.5', jpCm: 22.5, krMm: 225 },
  { footCm: 23.0, us: 6, uk: 4, eu: '37', jpCm: 23.0, krMm: 230 },
  { footCm: 23.5, us: 6.5, uk: 4.5, eu: '38', jpCm: 23.5, krMm: 235 },
  { footCm: 24.0, us: 7.5, uk: 5.5, eu: '39', jpCm: 24.0, krMm: 240 },
  { footCm: 24.5, us: 8, uk: 6, eu: '39.5', jpCm: 24.5, krMm: 245 },
  { footCm: 25.0, us: 9, uk: 7, eu: '40', jpCm: 25.0, krMm: 250 },
  { footCm: 25.5, us: 9.5, uk: 7.5, eu: '41', jpCm: 25.5, krMm: 255 },
  { footCm: 26.0, us: 10.5, uk: 8.5, eu: '42', jpCm: 26.0, krMm: 260 },
  { footCm: 26.5, us: 11.5, uk: 9.5, eu: '42.5', jpCm: 26.5, krMm: 265 },
] as const;

export interface WomensLookupResult {
  valid: boolean;
  error?: string;
  mode: WomensMode;
  heroLabel: string;
  heroValue: string;
  subText: string;
  advice: string;
  metrics: { label: string; value: string }[];
  copyLines: string[];
}

function invalid(mode: WomensMode, heroLabel: string, error: string): WomensLookupResult {
  return {
    valid: false,
    error,
    mode,
    heroLabel,
    heroValue: '—',
    subText: '修正輸入後即時顯示換算結果',
    advice: '',
    metrics: [],
    copyLines: [],
  };
}

function findRowIndex(
  val: number,
  minKey: 'bustMin' | 'waistMin' | 'hipMin',
  maxKey: 'bustMax' | 'waistMax' | 'hipMax'
): { idx: number; between: boolean } {
  for (let i = 0; i < WOMENS_CLOTHING_TABLE.length; i++) {
    const r = WOMENS_CLOTHING_TABLE[i];
    if (val >= r[minKey] && val <= r[maxKey]) {
      return { idx: i, between: false };
    }
  }
  for (let i = 0; i < WOMENS_CLOTHING_TABLE.length; i++) {
    if (val < WOMENS_CLOTHING_TABLE[i][minKey]) {
      return { idx: i, between: true };
    }
  }
  return { idx: WOMENS_CLOTHING_TABLE.length - 1, between: true };
}

export function lookupWomensTops(opts: {
  bustCm: number;
  waistCm: number;
  hipCm: number;
}): WomensLookupResult {
  const { bustCm, waistCm, hipCm } = opts;
  if (!Number.isFinite(bustCm) || bustCm <= 0) return invalid('tops', '建議女裝上身/裙', '請輸入大於0嘅胸圍(cm)');
  if (!Number.isFinite(waistCm) || waistCm <= 0) return invalid('tops', '建議女裝上身/裙', '請輸入大於0嘅腰圍(cm)');
  if (!Number.isFinite(hipCm) || hipCm <= 0) return invalid('tops', '建議女裝上身/裙', '請輸入大於0嘅臀圍(cm)');

  if (bustCm < 72 || bustCm > 115) return invalid('tops', '建議女裝上身/裙', '胸圍超出常見範圍(72–115cm)');
  if (waistCm < 54 || waistCm > 95) return invalid('tops', '建議女裝上身/裙', '腰圍超出常見範圍(54–95cm)');
  if (hipCm < 78 || hipCm > 120) return invalid('tops', '建議女裝上身/裙', '臀圍超出常見範圍(78–120cm)');

  const b = findRowIndex(bustCm, 'bustMin', 'bustMax');
  const w = findRowIndex(waistCm, 'waistMin', 'waistMax');
  const h = findRowIndex(hipCm, 'hipMin', 'hipMax');

  const maxIdx = Math.max(b.idx, w.idx, h.idx);
  const match = WOMENS_CLOTHING_TABLE[maxIdx];

  const isMismatch = !(b.idx === w.idx && w.idx === h.idx);
  const reasons: string[] = [];
  if (b.idx === maxIdx) reasons.push('胸圍');
  if (w.idx === maxIdx) reasons.push('腰圍');
  if (h.idx === maxIdx) reasons.push('臀圍');

  let advice = '';
  if (isMismatch) {
    advice = `三圍對應唔同尺碼(胸${WOMENS_CLOTHING_TABLE[b.idx].alpha} / 腰${WOMENS_CLOTHING_TABLE[w.idx].alpha} / 臀${WOMENS_CLOTHING_TABLE[h.idx].alpha})，已以最大圍「${reasons.join('、')}」為準建議${match.alpha}；如布料有彈性可按版型微調。`;
  } else if (b.between || w.between || h.between) {
    advice = `尺寸介乎兩個size邊緣，建議按版型同布料彈性揀(無彈性揀大一碼較穩陣)。`;
  } else {
    advice = `日本碼一般比歐美略細，韓國${match.kr}碼約對應此區間。`;
  }

  return {
    valid: true,
    mode: 'tops',
    heroLabel: '建議女裝上身/裙',
    heroValue: `國際 ${match.alpha}`,
    subText: `香港${match.hk} · 韓國${match.kr} · 歐洲${match.eu}`,
    advice,
    metrics: [
      { label: '英國(UK)', value: match.uk },
      { label: '美國(US)', value: match.us },
      { label: '歐洲(EU)', value: match.eu },
      { label: '日本(JP) / 韓國(KR)', value: `${match.jp} / ${match.kr}` },
    ],
    copyLines: [
      '【女裝上身/裙尺碼換算】',
      `三圍：胸${bustCm} / 腰${waistCm} / 臀${hipCm}cm`,
      `建議：香港${match.hk} / 國際${match.alpha}`,
      `UK ${match.uk} · US ${match.us} · EU ${match.eu} · JP ${match.jp} · KR ${match.kr}`,
    ],
  };
}

export function lookupWomensBySize(system: WomensSystem, alpha: string): WomensLookupResult {
  const match = WOMENS_CLOTHING_TABLE.find((r) => r.alpha === alpha);
  if (!match) return invalid('tops', '建議女裝上身/裙', '請選擇有效尺碼');

  return {
    valid: true,
    mode: 'tops',
    heroLabel: '女裝國際尺碼對照',
    heroValue: `國際 ${match.alpha}`,
    subText: `香港${match.hk} · 韓國${match.kr} · 歐洲${match.eu}`,
    advice: `參考三圍：胸${match.bustMin}–${match.bustMax} / 腰${match.waistMin}–${match.waistMax} / 臀${match.hipMin}–${match.hipMax}cm(${system.toUpperCase()}基準對照)。`,
    metrics: [
      { label: '英國(UK)', value: match.uk },
      { label: '美國(US)', value: match.us },
      { label: '歐洲(EU)', value: match.eu },
      { label: '日本(JP) / 韓國(KR)', value: `${match.jp} / ${match.kr}` },
    ],
    copyLines: [
      '【女裝國際尺碼對照】',
      `香港${match.hk} / 國際${match.alpha}`,
      `UK ${match.uk} · US ${match.us} · EU ${match.eu} · JP ${match.jp} · KR ${match.kr}`,
      `參考三圍：胸${match.bustMin}–${match.bustMax} / 腰${match.waistMin}–${match.waistMax} / 臀${match.hipMin}–${match.hipMax}cm`,
    ],
  };
}

export function lookupWomensPants(opts: {
  waistCm: number;
  hipCm: number;
}): WomensLookupResult {
  const { waistCm, hipCm } = opts;
  if (!Number.isFinite(waistCm) || waistCm <= 0) return invalid('pants', '建議女裝褲碼', '請輸入大於0嘅腰圍(cm)');
  if (!Number.isFinite(hipCm) || hipCm <= 0) return invalid('pants', '建議女裝褲碼', '請輸入大於0嘅臀圍(cm)');
  if (waistCm < 54 || waistCm > 95) return invalid('pants', '建議女裝褲碼', '腰圍超出常見範圍(54–95cm)');
  if (hipCm < 78 || hipCm > 120) return invalid('pants', '建議女裝褲碼', '臀圍超出常見範圍(78–120cm)');

  const w = findRowIndex(waistCm, 'waistMin', 'waistMax');
  const h = findRowIndex(hipCm, 'hipMin', 'hipMax');
  const maxIdx = Math.max(w.idx, h.idx);
  const match = WOMENS_CLOTHING_TABLE[maxIdx];

  const isMismatch = w.idx !== h.idx;
  const advice = isMismatch
    ? `腰圍(${WOMENS_CLOTHING_TABLE[w.idx].alpha})同臀圍(${WOMENS_CLOTHING_TABLE[h.idx].alpha})對應唔同碼，已以較大圍為準建議${match.alpha}；牛仔褲無彈性建議跟臀圍揀。`
    : `對應常見腰圍約${match.waistInch}，高腰/低腰版型略有差異。`;

  return {
    valid: true,
    mode: 'pants',
    heroLabel: '建議女裝褲碼',
    heroValue: `${match.alpha} (${match.waistInch})`,
    subText: `韓國${match.kr} · 歐洲EU ${match.eu} · 美國US ${match.us}`,
    advice,
    metrics: [
      { label: '英國(UK)', value: match.uk },
      { label: '美國(US)', value: match.us },
      { label: '歐洲(EU)', value: match.eu },
      { label: '韓國(KR) / 腰圍吋', value: `${match.kr} / ${match.waistInch}` },
    ],
    copyLines: [
      '【女裝褲碼換算】',
      `腰圍：${waistCm}cm / 臀圍：${hipCm}cm`,
      `建議：${match.alpha}(約${match.waistInch})`,
      `UK ${match.uk} · US ${match.us} · EU ${match.eu} · KR ${match.kr}`,
    ],
  };
}

export function lookupWomensShoes(footCm: number): WomensLookupResult {
  if (!Number.isFinite(footCm) || footCm <= 0) {
    return invalid('shoes', '建議女裝鞋碼', '請輸入大於0嘅腳長(cm)');
  }
  if (footCm < 21.0 || footCm > 27.5) {
    return invalid('shoes', '建議女裝鞋碼', '腳長超出常見女裝範圍(21.0–27.5cm)');
  }

  let match = WOMENS_SHOES_TABLE[0];
  let bestDiff = Math.abs(footCm - match.footCm);
  for (const row of WOMENS_SHOES_TABLE) {
    const diff = Math.abs(footCm - row.footCm);
    if (diff < bestDiff) {
      bestDiff = diff;
      match = row;
    }
  }

  const isBetween = bestDiff >= 0.2;
  const advice = isBetween
    ? `腳長${footCm}cm介乎兩碼之間，一般建議揀大半碼；著高跟鞋時腳掌受壓且容易向前滑，更宜留意鞋頭闊度同舒適度。`
    : `著高跟鞋時腳掌受壓且容易向前滑，如腳偏闊或介乎兩碼建議揀大半碼(以鞋楦為準)。`;

  return {
    valid: true,
    mode: 'shoes',
    heroLabel: '建議女裝鞋碼',
    heroValue: `EU ${match.eu} / US ${match.us}`,
    subText: `腳長基準 ${footCm}cm · UK ${match.uk}`,
    advice,
    metrics: [
      { label: 'UK', value: String(match.uk) },
      { label: 'US(女裝)', value: String(match.us) },
      { label: 'EU', value: match.eu },
      { label: 'JP / KR', value: `${match.jpCm}cm / ${match.krMm}mm` },
    ],
    copyLines: [
      '【女裝鞋碼換算】',
      `腳長：${footCm}cm`,
      `UK ${match.uk} · US ${match.us} · EU ${match.eu} · JP ${match.jpCm}cm · KR ${match.krMm}mm`,
    ],
  };
}

export function buildWomensCopyText(res: WomensLookupResult): string {
  if (!res.valid) return '';
  return [
    ...res.copyLines,
    '註：各品牌剪裁有差異，以購買店舖尺碼表為準',
  ].join('\n');
}

export function buildWomensShareText(res: WomensLookupResult): string {
  const copy = buildWomensCopyText(res);
  if (!copy) return '';
  return buildResultShareText({
    icon: '👗',
    title: '女裝尺碼換算',
    resultText: copy,
    cta: '你都對照吓各國女裝尺碼：',
    slug: 'womens-size',
    url: '/tools/womens-size/',
  });
}
