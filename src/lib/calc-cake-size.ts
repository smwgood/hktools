import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type CakeCalcMode = 'by-people' | 'by-pounds';
export type CakeOccasion = 'dessert' | 'main' | 'kids';

export const GRAMS_PER_LB = 453.59237;
export const STANDARD_CAKE_SIZES_LB: readonly number[] = [1, 1.5, 2, 2.5, 3, 4, 5];

export interface CakeSizeSpec {
  lbs: number;
  roundInch: string;
  squareInch: string;
  squareCm: string;
}

export const CAKE_SIZE_TABLE: readonly CakeSizeSpec[] = [
  { lbs: 1, roundInch: '6', squareInch: '6×6', squareCm: '約15×15cm' },
  { lbs: 1.5, roundInch: '7', squareInch: '6.5×6.5', squareCm: '約16.5×16.5cm' },
  { lbs: 2, roundInch: '8', squareInch: '7×7', squareCm: '約18×18cm' },
  { lbs: 2.5, roundInch: '9', squareInch: '8×8', squareCm: '約20×20cm' },
  { lbs: 3, roundInch: '10', squareInch: '9×9', squareCm: '約23×23cm' },
  { lbs: 4, roundInch: '12', squareInch: '10.5×10.5', squareCm: '約27×27cm' },
  { lbs: 5, roundInch: '14', squareInch: '12×12', squareCm: '約30×30cm' },
] as const;

export interface OccasionMeta {
  id: CakeOccasion;
  label: string;
  desc: string;
  gramsPerAdult: number;
  minGrams: number;
  maxGrams: number;
}

export const OCCASION_MAP: Record<CakeOccasion, OccasionMeta> = {
  dessert: {
    id: 'dessert',
    label: '生日飯後甜品',
    desc: '食完正餐一人細件',
    gramsPerAdult: 90,
    minGrams: 75,
    maxGrams: 113,
  },
  main: {
    id: 'main',
    label: '下午茶主角',
    desc: '茶聚主食一人大件啲',
    gramsPerAdult: 140,
    minGrams: 115,
    maxGrams: 165,
  },
  kids: {
    id: 'kids',
    label: '小童生日會',
    desc: '小朋友派對份量',
    gramsPerAdult: 85,
    minGrams: 70,
    maxGrams: 105,
  },
};

function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * f) / f;
}

export function getCakeSpec(lbs: number): CakeSizeSpec {
  const exact = CAKE_SIZE_TABLE.find((s) => Math.abs(s.lbs - lbs) < 1e-4);
  if (exact) return exact;
  // Find nearest spec for display reference
  let nearest = CAKE_SIZE_TABLE[0];
  let bestDiff = Math.abs(lbs - nearest.lbs);
  for (const s of CAKE_SIZE_TABLE) {
    const diff = Math.abs(lbs - s.lbs);
    if (diff < bestDiff) {
      bestDiff = diff;
      nearest = s;
    }
  }
  return {
    lbs: roundTo(lbs, 1),
    roundInch: lbs > 5 ? `約${nearest.roundInch}+` : `約${nearest.roundInch}`,
    squareInch: lbs > 5 ? `約${nearest.squareInch}+` : `約${nearest.squareInch}`,
    squareCm: nearest.squareCm,
  };
}

/**
 * Round required pounds UP to a standard HK bakery size (1, 1.5, 2, 2.5, 3, 4, 5).
 * Returns null if > 5 lb (caller should split into two or more cakes).
 */
export function roundUpToStandardCakeLb(rawLbs: number): number | null {
  const eps = 1e-6;
  for (const sz of STANDARD_CAKE_SIZES_LB) {
    if (rawLbs <= sz + eps) return sz;
  }
  return null;
}

/**
 * Split a required weight (> 5 lb) into balanced standard cake sizes (e.g. 6 lb -> [3, 3], 7 lb -> [4, 3]).
 */
export function splitIntoCakes(rawLbs: number): number[] {
  const single = roundUpToStandardCakeLb(rawLbs);
  if (single !== null) return [single];

  const targetHalf = rawLbs / 2;
  const first = roundUpToStandardCakeLb(Math.ceil(targetHalf * 2) / 2);
  if (first !== null) {
    const remainder = Math.max(1, rawLbs - first);
    const second = roundUpToStandardCakeLb(remainder);
    if (second !== null) {
      return [first, second].sort((a, b) => b - a);
    }
  }

  // Very large party (> 10 lb): break into 5 lb cakes + remainder
  const cakes: number[] = [];
  let rem = rawLbs;
  while (rem > 5 + 1e-6) {
    cakes.push(5);
    rem -= 5;
  }
  const last = roundUpToStandardCakeLb(Math.max(1, rem)) ?? 5;
  cakes.push(last);
  return cakes.sort((a, b) => b - a);
}

export interface CakeCalcResult {
  valid: boolean;
  error?: string;
  mode: CakeCalcMode;
  occasion: CakeOccasion;
  occasionLabel: string;
  adults: number;
  children: number;
  childWeight: number;
  effectivePeople: number;
  gramsPerAdult: number;
  rawRequiredLbs: number;
  recommendedCakes: number[]; // standard sizes e.g. [2] or [4, 3]
  totalLbs: number;
  totalGrams: number;
  isMultiCake: boolean;
  servingMin: number;
  servingMax: number;
  roundInchText: string;
  squareText: string;
  suggestedSlices: number;
  gramsPerSlice: number;
  pricePerLb: number | null;
  totalPrice: number | null;
  priceError?: string;
}

export function calcCakeByPeople(opts: {
  adults: number;
  children: number;
  occasion: CakeOccasion;
  childWeight?: number;
  customGramsPerAdult?: number | null;
  pricePerLb?: number | null;
}): CakeCalcResult {
  const { adults, children, occasion } = opts;
  const occ = OCCASION_MAP[occasion];
  const childWeight =
    Number.isFinite(opts.childWeight) && (opts.childWeight as number) >= 0
      ? (opts.childWeight as number)
      : 0.5;

  if (!Number.isFinite(adults) || adults < 0 || !Number.isFinite(children) || children < 0) {
    return makeInvalid('by-people', occasion, '人數唔可以係負數或空白');
  }
  if (adults === 0 && children === 0) {
    return makeInvalid('by-people', occasion, '請輸入至少1位成人或小童');
  }

  const gramsPerAdult =
    opts.customGramsPerAdult && Number.isFinite(opts.customGramsPerAdult) && opts.customGramsPerAdult > 0
      ? opts.customGramsPerAdult
      : occ.gramsPerAdult;

  const effectivePeople = adults + children * childWeight;
  const rawGrams = effectivePeople * gramsPerAdult;
  const rawRequiredLbs = rawGrams / GRAMS_PER_LB;
  const recommendedCakes = splitIntoCakes(rawRequiredLbs);
  const totalLbs = roundTo(recommendedCakes.reduce((s, x) => s + x, 0), 1);
  const totalGrams = Math.round(totalLbs * GRAMS_PER_LB);

  const specSummary = formatCakeSpecs(recommendedCakes);
  const servingRange = computeServingRange(totalGrams, occasion, opts.customGramsPerAdult);
  const suggestedSlices = Math.max(4, Math.round(totalGrams / gramsPerAdult));
  const gramsPerSlice = Math.round(totalGrams / suggestedSlices);

  const priceCheck = computeTotalPrice(totalLbs, opts.pricePerLb);

  return {
    valid: true,
    mode: 'by-people',
    occasion,
    occasionLabel: occ.label,
    adults,
    children,
    childWeight,
    effectivePeople: roundTo(effectivePeople, 1),
    gramsPerAdult: Math.round(gramsPerAdult),
    rawRequiredLbs: roundTo(rawRequiredLbs, 2),
    recommendedCakes,
    totalLbs,
    totalGrams,
    isMultiCake: recommendedCakes.length > 1,
    servingMin: servingRange.min,
    servingMax: servingRange.max,
    roundInchText: specSummary.round,
    squareText: specSummary.square,
    suggestedSlices,
    gramsPerSlice,
    pricePerLb: priceCheck.pricePerLb,
    totalPrice: priceCheck.totalPrice,
    priceError: priceCheck.error,
  };
}

export function calcCakeByPounds(opts: {
  pounds: number;
  occasion: CakeOccasion;
  customGramsPerAdult?: number | null;
  pricePerLb?: number | null;
}): CakeCalcResult {
  const { pounds, occasion } = opts;
  const occ = OCCASION_MAP[occasion];

  if (!Number.isFinite(pounds) || pounds <= 0) {
    return makeInvalid('by-pounds', occasion, '蛋糕磅數必須大於0');
  }

  const gramsPerAdult =
    opts.customGramsPerAdult && Number.isFinite(opts.customGramsPerAdult) && opts.customGramsPerAdult > 0
      ? opts.customGramsPerAdult
      : occ.gramsPerAdult;

  const totalLbs = roundTo(pounds, 2);
  const totalGrams = Math.round(totalLbs * GRAMS_PER_LB);
  const servingRange = computeServingRange(totalGrams, occasion, opts.customGramsPerAdult);
  const spec = getCakeSpec(totalLbs);
  const suggestedSlices = Math.max(4, Math.round(totalGrams / gramsPerAdult));
  const gramsPerSlice = Math.round(totalGrams / suggestedSlices);
  const priceCheck = computeTotalPrice(totalLbs, opts.pricePerLb);

  return {
    valid: true,
    mode: 'by-pounds',
    occasion,
    occasionLabel: occ.label,
    adults: Math.round((servingRange.min + servingRange.max) / 2),
    children: 0,
    childWeight: 0.5,
    effectivePeople: Math.round((servingRange.min + servingRange.max) / 2),
    gramsPerAdult: Math.round(gramsPerAdult),
    rawRequiredLbs: totalLbs,
    recommendedCakes: splitIntoCakes(totalLbs),
    totalLbs,
    totalGrams,
    isMultiCake: totalLbs > 5,
    servingMin: servingRange.min,
    servingMax: servingRange.max,
    roundInchText: `約${spec.roundInch}吋`,
    squareText: `約${spec.squareInch}吋(${spec.squareCm})`,
    suggestedSlices,
    gramsPerSlice,
    pricePerLb: priceCheck.pricePerLb,
    totalPrice: priceCheck.totalPrice,
    priceError: priceCheck.error,
  };
}

function computeServingRange(
  totalGrams: number,
  occasion: CakeOccasion,
  customGrams?: number | null
): { min: number; max: number } {
  if (customGrams && Number.isFinite(customGrams) && customGrams > 0) {
    const mid = totalGrams / customGrams;
    const min = Math.max(1, Math.floor(mid * 0.85));
    const max = Math.max(min, Math.ceil(mid * 1.15));
    return { min, max };
  }
  const occ = OCCASION_MAP[occasion];
  const min = Math.max(1, Math.floor(totalGrams / occ.maxGrams));
  const max = Math.max(min, Math.round(totalGrams / occ.minGrams));
  return { min, max };
}

function formatCakeSpecs(cakes: number[]): { round: string; square: string } {
  if (cakes.length === 1) {
    const sp = getCakeSpec(cakes[0]);
    return {
      round: `約${sp.roundInch}吋`,
      square: `約${sp.squareInch}吋(${sp.squareCm})`,
    };
  }
  const roundParts = cakes.map((c) => `${c}磅約${getCakeSpec(c).roundInch}吋`);
  const sqParts = cakes.map((c) => `${c}磅約${getCakeSpec(c).squareInch}吋`);
  return {
    round: roundParts.join(' + '),
    square: sqParts.join(' + '),
  };
}

function computeTotalPrice(
  totalLbs: number,
  pricePerLb?: number | null
): { pricePerLb: number | null; totalPrice: number | null; error?: string } {
  if (pricePerLb === null || pricePerLb === undefined) {
    return { pricePerLb: null, totalPrice: null };
  }
  if (!Number.isFinite(pricePerLb) || pricePerLb < 0) {
    return { pricePerLb: null, totalPrice: null, error: '每磅價錢唔可以係負數' };
  }
  if (pricePerLb === 0) {
    return { pricePerLb: 0, totalPrice: null };
  }
  return {
    pricePerLb,
    totalPrice: roundTo(totalLbs * pricePerLb, 2),
  };
}

function makeInvalid(mode: CakeCalcMode, occasion: CakeOccasion, error: string): CakeCalcResult {
  return {
    valid: false,
    error,
    mode,
    occasion,
    occasionLabel: OCCASION_MAP[occasion].label,
    adults: 0,
    children: 0,
    childWeight: 0.5,
    effectivePeople: 0,
    gramsPerAdult: OCCASION_MAP[occasion].gramsPerAdult,
    rawRequiredLbs: 0,
    recommendedCakes: [],
    totalLbs: 0,
    totalGrams: 0,
    isMultiCake: false,
    servingMin: 0,
    servingMax: 0,
    roundInchText: '—',
    squareText: '—',
    suggestedSlices: 0,
    gramsPerSlice: 0,
    pricePerLb: null,
    totalPrice: null,
  };
}

export function buildCakeCopyText(res: CakeCalcResult): string {
  if (!res.valid) return '';
  const lines: string[] = [];

  if (res.mode === 'by-people') {
    const pplText =
      res.children > 0 ? `${res.adults}位成人+${res.children}位小童` : `${res.adults}位成人`;
    lines.push(`聚會人數：${pplText}(${res.occasionLabel})`);
    if (res.isMultiCake) {
      lines.push(`建議訂${res.recommendedCakes.length}個蛋糕：${res.recommendedCakes.map((c) => `${c}磅`).join(' + ')}(共${res.totalLbs}磅)`);
    } else {
      lines.push(`建議蛋糕磅數：${res.totalLbs}磅`);
    }
    lines.push(`大約尺寸(圓形)：${res.roundInchText}`);
  } else {
    lines.push(`蛋糕磅數：${res.totalLbs}磅(${res.roundInchText})`);
    lines.push(`場景：${res.occasionLabel}`);
    lines.push(`預計夠食人數：約${res.servingMin}–${res.servingMax}人`);
  }

  lines.push(`切件參考：可切約${res.suggestedSlices}件(每件約${res.gramsPerSlice}g)`);
  if (res.totalPrice !== null) {
    lines.push(`估算預算：約${formatHkdAmount(res.totalPrice)}(按自填每磅${formatHkdAmount(res.pricePerLb ?? 0)})`);
  }
  lines.push('註：香港餅店常見約數，實際尺寸以訂購餅店標示為準');
  return lines.join('\n');
}

export function buildCakeShareText(res: CakeCalcResult): string {
  const copyText = buildCakeCopyText(res);
  if (!copyText) return '';
  return buildResultShareText({
    icon: '🎂',
    title: '蛋糕磅數人數換算',
    resultText: copyText,
    cta: '你都計吓要訂幾多磅：',
    slug: 'cake-size',
    url: '/tools/cake-size/',
  });
}
