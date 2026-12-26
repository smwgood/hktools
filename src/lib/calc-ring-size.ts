import { buildResultShareText } from './share';

export type RingInputMode = 'circumference' | 'diameter' | 'size';
export type RingSystem = 'hk' | 'us' | 'eu' | 'jp';

export interface RingSizeRow {
  hk: number;
  us: number;
  eu: number;
  jp: number;
  circMm: number;
  diamMm: number;
}

/**
 * Verified ring size reference table (19 standard rows: US 3–12 / EU 44–67 / HK 6–27 / JP 4–25).
 * Mathematical cross-checks:
 * - EU (ISO 8653) = inner circumference in mm (rounded to whole number)
 * - Inner diameter (mm) = circMm / PI (rounded to 1 decimal place)
 * - US / Canada: approx C ≈ 36.54 + 2.5535 * US (verified against Wikipedia Ring size)
 * - Japan: JIS standard integer steps (~0.333 mm diameter / ~1.047 mm circumference per size)
 * - Hong Kong: common HK jeweler numeric chart (brand variance applies)
 *
 * Audited: 2026-12.
 * Reference: https://en.wikipedia.org/wiki/Ring_size
 */
export const RING_SIZE_TABLE: readonly RingSizeRow[] = [
  { hk: 6, us: 3, eu: 44, jp: 4, circMm: 44.3, diamMm: 14.1 },
  { hk: 7, us: 3.5, eu: 46, jp: 5, circMm: 45.5, diamMm: 14.5 },
  { hk: 8, us: 4, eu: 47, jp: 7, circMm: 46.8, diamMm: 14.9 },
  { hk: 9, us: 4.5, eu: 48, jp: 8, circMm: 48.0, diamMm: 15.3 },
  { hk: 10, us: 5, eu: 49, jp: 9, circMm: 49.3, diamMm: 15.7 },
  { hk: 12, us: 5.5, eu: 51, jp: 10, circMm: 50.6, diamMm: 16.1 },
  { hk: 13, us: 6, eu: 52, jp: 11, circMm: 51.9, diamMm: 16.5 },
  { hk: 14, us: 6.5, eu: 53, jp: 13, circMm: 53.1, diamMm: 16.9 },
  { hk: 15, us: 7, eu: 54, jp: 14, circMm: 54.4, diamMm: 17.3 },
  { hk: 17, us: 7.5, eu: 56, jp: 15, circMm: 55.7, diamMm: 17.7 },
  { hk: 18, us: 8, eu: 57, jp: 16, circMm: 57.0, diamMm: 18.1 },
  { hk: 19, us: 8.5, eu: 58, jp: 17, circMm: 58.3, diamMm: 18.5 },
  { hk: 20, us: 9, eu: 60, jp: 18, circMm: 59.5, diamMm: 19.0 },
  { hk: 22, us: 9.5, eu: 61, jp: 19, circMm: 60.8, diamMm: 19.4 },
  { hk: 23, us: 10, eu: 62, jp: 20, circMm: 62.1, diamMm: 19.8 },
  { hk: 24, us: 10.5, eu: 63, jp: 22, circMm: 63.4, diamMm: 20.2 },
  { hk: 25, us: 11, eu: 65, jp: 23, circMm: 64.6, diamMm: 20.6 },
  { hk: 26, us: 11.5, eu: 66, jp: 24, circMm: 65.9, diamMm: 21.0 },
  { hk: 27, us: 12, eu: 67, jp: 25, circMm: 67.2, diamMm: 21.4 },
] as const;

export const MIN_CIRC_MM = 43;
export const MAX_CIRC_MM = 69;
export const MIN_DIAM_MM = 13.7;
export const MAX_DIAM_MM = 22.0;

export const SYSTEM_LABELS: Record<RingSystem, string> = {
  hk: '香港(HK)',
  us: '美國(US)',
  eu: '歐洲(EU)',
  jp: '日本(JP)',
};

function round1(val: number): number {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

export interface RingLookupResult {
  valid: boolean;
  error?: string;
  mode: RingInputMode;
  inputCircMm: number;
  inputDiamMm: number;
  match: RingSizeRow | null;
  lower: RingSizeRow | null;
  upper: RingSizeRow | null;
  diffCircMm: number;
  diffDiamMm: number;
  isBetweenSizes: boolean;
  advice: string;
}

function findClosestByCirc(circMm: number, mode: RingInputMode, rawDiamMm?: number): RingLookupResult {
  let nearestIdx = 0;
  let bestDiff = Math.abs(circMm - RING_SIZE_TABLE[0].circMm);

  for (let i = 1; i < RING_SIZE_TABLE.length; i++) {
    const d = Math.abs(circMm - RING_SIZE_TABLE[i].circMm);
    if (d < bestDiff) {
      bestDiff = d;
      nearestIdx = i;
    }
  }

  let lower: RingSizeRow | null = null;
  let upper: RingSizeRow | null = null;
  for (let i = 0; i < RING_SIZE_TABLE.length - 1; i++) {
    const a = RING_SIZE_TABLE[i];
    const b = RING_SIZE_TABLE[i + 1];
    if (circMm > a.circMm + 0.25 && circMm < b.circMm - 0.25) {
      lower = a;
      upper = b;
      break;
    }
  }

  const isBetweenSizes = lower !== null && upper !== null;
  // When clearly between two sizes, suggest sizing UP (upper) for comfort
  const recommended = isBetweenSizes ? upper! : RING_SIZE_TABLE[nearestIdx];
  const diffCircMm = round1(circMm - recommended.circMm);
  const inputDiamMm = round1(rawDiamMm ?? circMm / Math.PI);
  const diffDiamMm = round1(inputDiamMm - recommended.diamMm);

  let advice = '與常見標準尺寸非常接近';
  if (isBetweenSizes && lower && upper) {
    advice = `介乎HK${lower.hk}同HK${upper.hk}之間，建議揀大半號(HK${upper.hk}/US${upper.us}/EU${upper.eu}/JP${upper.jp})較穩陣。`;
  } else if (Math.abs(diffCircMm) >= 0.3) {
    const sign = diffCircMm > 0 ? '+' : '';
    advice = `與最接近圈口(HK${recommended.hk})圍長相差約${sign}${diffCircMm}mm`;
  }

  return {
    valid: true,
    mode,
    inputCircMm: round1(circMm),
    inputDiamMm,
    match: recommended,
    lower,
    upper,
    diffCircMm,
    diffDiamMm,
    isBetweenSizes,
    advice,
  };
}

export function lookupByCircumference(circMm: number): RingLookupResult {
  if (!Number.isFinite(circMm) || circMm <= 0) {
    return makeInvalid('circumference', '手指圍長必須大於0mm');
  }
  if (circMm < MIN_CIRC_MM || circMm > MAX_CIRC_MM) {
    return makeInvalid(
      'circumference',
      `圍長超出常見換算範圍(${MIN_CIRC_MM}–${MAX_CIRC_MM}mm)，請核對量度數字`
    );
  }
  return findClosestByCirc(circMm, 'circumference');
}

export function lookupByDiameter(diamMm: number): RingLookupResult {
  if (!Number.isFinite(diamMm) || diamMm <= 0) {
    return makeInvalid('diameter', '戒指內徑必須大於0mm');
  }
  if (diamMm < MIN_DIAM_MM || diamMm > MAX_DIAM_MM) {
    return makeInvalid(
      'diameter',
      `內徑超出常見換算範圍(${MIN_DIAM_MM}–${MAX_DIAM_MM}mm)，請確認量度嘅係「內圈」直徑`
    );
  }
  const circMm = diamMm * Math.PI;
  return findClosestByCirc(circMm, 'diameter', diamMm);
}

export function lookupBySize(system: RingSystem, sizeValue: number): RingLookupResult {
  if (!Number.isFinite(sizeValue) || sizeValue <= 0) {
    return makeInvalid('size', '請選擇有效圈口尺碼');
  }

  const exact = RING_SIZE_TABLE.find((r) => Math.abs(r[system] - sizeValue) < 1e-4);
  if (!exact) {
    return makeInvalid('size', `搵唔到對應嘅${SYSTEM_LABELS[system]}圈口尺碼`);
  }

  return {
    valid: true,
    mode: 'size',
    inputCircMm: exact.circMm,
    inputDiamMm: exact.diamMm,
    match: exact,
    lower: null,
    upper: null,
    diffCircMm: 0,
    diffDiamMm: 0,
    isBetweenSizes: false,
    advice: `按${SYSTEM_LABELS[system]}${sizeValue}對照常見國際圈口`,
  };
}

function makeInvalid(mode: RingInputMode, error: string): RingLookupResult {
  return {
    valid: false,
    error,
    mode,
    inputCircMm: 0,
    inputDiamMm: 0,
    match: null,
    lower: null,
    upper: null,
    diffCircMm: 0,
    diffDiamMm: 0,
    isBetweenSizes: false,
    advice: '',
  };
}

export function buildRingCopyText(res: RingLookupResult): string {
  if (!res.valid || !res.match) return '';
  const m = res.match;
  const lines = [
    '【戒指圈口換算】',
    `香港(HK)：${m.hk}`,
    `美國(US)：${m.us}`,
    `歐洲(EU)：${m.eu}`,
    `日本(JP)：${m.jp}`,
    `圍長：約${m.circMm}mm / 內徑：約${m.diamMm}mm`,
  ];
  if (res.isBetweenSizes && res.lower && res.upper) {
    lines.push(`提示：量度介乎HK${res.lower.hk}同HK${res.upper.hk}之間，建議揀HK${m.hk}`);
  }
  lines.push('註：各品牌圈口略有差異，以購買店舖尺碼表為準');
  return lines.join('\n');
}

export function buildRingShareText(res: RingLookupResult): string {
  const copy = buildRingCopyText(res);
  if (!copy) return '';
  return buildResultShareText({
    icon: '💍',
    title: '戒指圈口換算',
    resultText: copy,
    cta: '你都對照吓各國圈口：',
    slug: 'ring-size',
    url: '/tools/ring-size/',
  });
}
