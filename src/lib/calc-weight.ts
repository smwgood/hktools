import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type WeightUnit =
  | 'catty'
  | 'tael'
  | 'g'
  | 'kg'
  | 'lb'
  | 'oz'
  | 'mace'
  | 'candareen'
  | 'shijin'
  | 'taijin';

export type PriceUnit = 'per-catty' | 'per-tael' | 'per-lb' | 'per-100g' | 'per-kg';

/** 香港標準精確換算：1 斤 = 16 兩 = 604.78982 克 */
export const G_PER_CATTY = 604.78982;
export const G_PER_TAEL = G_PER_CATTY / 16; // 37.79936375 克
export const G_PER_MACE = G_PER_TAEL / 10; // 1 錢 = 0.1 兩 = 3.779936375 克
export const G_PER_CANDAREEN = G_PER_TAEL / 100; // 1 分 = 0.01 兩 = 0.3779936375 克
export const G_PER_SHIJIN = 500; // 內地市斤 = 500 克
export const G_PER_TAIJIN = 600; // 台灣台斤 = 600 克
export const G_PER_KG = 1000;
export const G_PER_LB = 453.59237;
export const G_PER_OZ = G_PER_LB / 16; // 28.349523125 克

export const UNIT_DISPLAY_NAMES: Record<WeightUnit, string> = {
  catty: '斤',
  tael: '兩',
  g: '克',
  kg: '千克',
  lb: '磅',
  oz: '安士',
  mace: '錢',
  candareen: '分',
  shijin: '市斤',
  taijin: '台斤',
};

export interface WeightValues {
  catty: number;
  tael: number;
  g: number;
  kg: number;
  lb: number;
  oz: number;
  mace: number;
  candareen: number;
  shijin: number;
  taijin: number;
  rawGrams: number;
}

export interface CompoundCattyTaelResult {
  normalizedCatty: number;
  normalizedTael: number;
  didCarry: boolean;
  weights: WeightValues;
}

export interface EquivalentPrices {
  perCatty: number;
  perTael: number;
  perLb: number;
  per100g: number;
  perKg: number;
  pricePerGram: number;
}

export const FACTOR_TO_G: Record<WeightUnit, number> = {
  g: 1,
  kg: G_PER_KG,
  lb: G_PER_LB,
  oz: G_PER_OZ,
  catty: G_PER_CATTY,
  tael: G_PER_TAEL,
  mace: G_PER_MACE,
  candareen: G_PER_CANDAREEN,
  shijin: G_PER_SHIJIN,
  taijin: G_PER_TAIJIN,
};

export const PRICE_UNIT_G: Record<PriceUnit, number> = {
  'per-catty': G_PER_CATTY,
  'per-tael': G_PER_TAEL,
  'per-lb': G_PER_LB,
  'per-100g': 100,
  'per-kg': G_PER_KG,
};

function sanitize(value: number): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function smartRoundWeight(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  const abs = Math.abs(value);
  if (abs < 0.01) return roundTo(value, 6);
  if (abs < 1) return roundTo(value, 4);
  if (abs < 10) return roundTo(value, 3);
  if (abs < 1000) return roundTo(value, 2);
  return roundTo(value, 1);
}

export function formatSmartWeight(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  return smartRoundWeight(value).toLocaleString('en-HK', { maximumFractionDigits: 6 });
}

export function convertWeight(value: number, from: WeightUnit): WeightValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  const grams = v * FACTOR_TO_G[from];

  return {
    catty: from === 'catty' ? v : smartRoundWeight(grams / G_PER_CATTY),
    tael: from === 'tael' ? v : smartRoundWeight(grams / G_PER_TAEL),
    g: from === 'g' ? v : smartRoundWeight(grams),
    kg: from === 'kg' ? v : smartRoundWeight(grams / G_PER_KG),
    lb: from === 'lb' ? v : smartRoundWeight(grams / G_PER_LB),
    oz: from === 'oz' ? v : smartRoundWeight(grams / G_PER_OZ),
    mace: from === 'mace' ? v : smartRoundWeight(grams / G_PER_MACE),
    candareen: from === 'candareen' ? v : smartRoundWeight(grams / G_PER_CANDAREEN),
    shijin: from === 'shijin' ? v : smartRoundWeight(grams / G_PER_SHIJIN),
    taijin: from === 'taijin' ? v : smartRoundWeight(grams / G_PER_TAIJIN),
    rawGrams: grams,
  };
}

export function convertCattyTael(catty: number, tael: number): CompoundCattyTaelResult | null {
  const c = sanitize(catty);
  const t = sanitize(tael);
  if (c === null || t === null) return null;

  const didCarry = t >= 16;
  const extraCatty = Math.floor(t / 16);
  const normalizedCatty = c + extraCatty;
  const normalizedTael = roundTo(t - extraCatty * 16, 4);
  const totalGrams = c * G_PER_CATTY + t * G_PER_TAEL;
  const weights = convertWeight(totalGrams, 'g')!;
  weights.g = smartRoundWeight(totalGrams);

  return {
    normalizedCatty,
    normalizedTael,
    didCarry,
    weights,
  };
}

export function convertUnitPrice(price: number, fromUnit: PriceUnit): EquivalentPrices | null {
  const p = sanitize(price);
  if (p === null) return null;

  const pricePerGram = p / PRICE_UNIT_G[fromUnit];

  return {
    perCatty: roundTo(pricePerGram * G_PER_CATTY, 2),
    perTael: roundTo(pricePerGram * G_PER_TAEL, 2),
    perLb: roundTo(pricePerGram * G_PER_LB, 2),
    per100g: roundTo(pricePerGram * 100, 2),
    perKg: roundTo(pricePerGram * G_PER_KG, 2),
    pricePerGram,
  };
}

export function translatePriceBetweenUnits(
  price: number,
  fromUnit: PriceUnit,
  toUnit: PriceUnit
): number | null {
  const p = sanitize(price);
  if (p === null) return null;
  if (fromUnit === toUnit) return roundTo(p, 2);
  const pricePerGram = p / PRICE_UNIT_G[fromUnit];
  return roundTo(pricePerGram * PRICE_UNIT_G[toUnit], 2);
}

export function buildWeightCopyText(opts: {
  weights: WeightValues | null;
  primaryUnit: WeightUnit;
  prices?: EquivalentPrices | null;
  buyGrams?: number;
}): string {
  if (!opts.weights) return '';
  const w = opts.weights;
  const pName = UNIT_DISPLAY_NAMES[opts.primaryUnit];
  const pVal = formatSmartWeight(w[opts.primaryUnit]);
  const lines: string[] = [
    `重量換算：${pVal}${pName}`,
    `${formatSmartWeight(w.catty)}斤 · ${formatSmartWeight(w.tael)}兩 · ${formatSmartWeight(w.g)}克 · ${formatSmartWeight(w.kg)}千克 · ${formatSmartWeight(w.lb)}磅 · ${formatSmartWeight(w.oz)}安士`,
  ];

  if (opts.prices) {
    lines.push(
      `單價對照：每斤${formatHkdAmount(opts.prices.perCatty)} · 每兩${formatHkdAmount(opts.prices.perTael)} · 每磅${formatHkdAmount(opts.prices.perLb)} · 每100克${formatHkdAmount(opts.prices.per100g)} · 每千克${formatHkdAmount(opts.prices.perKg)}`
    );
    if (opts.buyGrams !== undefined && opts.buyGrams > 0) {
      const total = roundTo(opts.prices.pricePerGram * opts.buyGrams, 2);
      lines.push(`預計總價(${formatSmartWeight(opts.buyGrams)}克)：${formatHkdAmount(total)}`);
    }
  }

  return lines.join('\n');
}

export function buildWeightShareText(opts: {
  weights: WeightValues | null;
  primaryUnit: WeightUnit;
  prices?: EquivalentPrices | null;
  buyGrams?: number;
}): string {
  const clean = buildWeightCopyText(opts);
  if (!clean) return '';
  return buildResultShareText({
    icon: '⚖️',
    title: '港式斤兩/磅安士換算',
    resultText: clean,
    cta: '你買嘢都可以即刻換算：',
    slug: 'weight-converter',
    url: '/tools/weight-converter/',
  });
}
