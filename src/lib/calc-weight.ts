export type WeightUnit = 'g' | 'kg' | 'lb' | 'oz' | 'catty' | 'tael';
export type PriceUnit = 'per-catty' | 'per-lb' | 'per-100g' | 'per-kg' | 'per-tael';

/** 香港司馬斤精確換算：1 司馬斤 = 16 司馬兩 = 604.78982 g */
export const G_PER_CATTY = 604.78982;
export const G_PER_TAEL = G_PER_CATTY / 16; // 37.79936375 g
export const G_PER_KG = 1000;
export const G_PER_LB = 453.59237;
export const G_PER_OZ = G_PER_LB / 16; // 28.349523125 g

export interface WeightValues {
  g: number;
  kg: number;
  lb: number;
  oz: number;
  catty: number;
  tael: number;
}

export interface EquivalentPrices {
  perCatty: number;
  perTael: number;
  perLb: number;
  per100g: number;
  perKg: number;
}

const FACTOR_TO_G: Record<WeightUnit, number> = {
  g: 1,
  kg: G_PER_KG,
  lb: G_PER_LB,
  oz: G_PER_OZ,
  catty: G_PER_CATTY,
  tael: G_PER_TAEL,
};

const PRICE_UNIT_G: Record<PriceUnit, number> = {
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

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function convertWeight(value: number, from: WeightUnit): WeightValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  const grams = v * FACTOR_TO_G[from];

  return {
    g: roundTo(from === 'g' ? v : grams, 2),
    kg: roundTo(from === 'kg' ? v : grams / G_PER_KG, 4),
    lb: roundTo(from === 'lb' ? v : grams / G_PER_LB, 3),
    oz: roundTo(from === 'oz' ? v : grams / G_PER_OZ, 2),
    catty: roundTo(from === 'catty' ? v : grams / G_PER_CATTY, 3),
    tael: roundTo(from === 'tael' ? v : grams / G_PER_TAEL, 2),
  };
}

export function convertUnitPrice(price: number, fromUnit: PriceUnit): EquivalentPrices | null {
  const p = sanitize(price);
  if (p === null) return null;

  const pricePerG = p / PRICE_UNIT_G[fromUnit];

  return {
    perCatty: roundTo(pricePerG * G_PER_CATTY, 2),
    perTael: roundTo(pricePerG * G_PER_TAEL, 2),
    perLb: roundTo(pricePerG * G_PER_LB, 2),
    per100g: roundTo(pricePerG * 100, 2),
    perKg: roundTo(pricePerG * G_PER_KG, 2),
  };
}
