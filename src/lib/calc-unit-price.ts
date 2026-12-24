export type UnitType = 'g' | 'kg' | 'ml' | 'L' | 'pcs';
export type UnitGroup = 'weight' | 'volume' | 'count';
export type PromoType = 'regular' | 'buy2get1' | 'secondHalf' | 'buy1get1';

export interface ProductInput {
  price: number; // 單件售價（港元）
  quantity: number; // 單件容量／重量／數量
  unit: UnitType;
  promo: PromoType;
}

export interface ProductEvaluation {
  valid: boolean;
  group: UnitGroup;
  packCount: number; // 優惠組合總件數
  totalCostCents: number; // 優惠組合總價（毫子）
  totalCost: number;
  baseQuantity: number; // 換算後總基準量（g / ml / pcs）
  unitPrice: number; // 每 100g / 100ml / 1 件 價格（港元）
  unitLabel: string; // '/ 100g' | '/ 100ml' | '/ 件'
}

export type CompareStatus = 'a-cheaper' | 'b-cheaper' | 'tie' | 'incompatible' | 'incomplete';

export interface UnitPriceComparison {
  productA: ProductEvaluation;
  productB: ProductEvaluation;
  status: CompareStatus;
  cheaperPercent: number; // 平幾多 %（四捨五入至小數點後 1 位）
  diffPerUnit: number; // 每 100g / 100ml / 1 件 相差金額
}

export const UNIT_LABELS: Record<UnitType, string> = {
  g: '克 (g)',
  kg: '公斤 (kg)',
  ml: '毫升 (ml)',
  L: '公升 (L)',
  pcs: '件',
};

export const PROMO_LABELS: Record<PromoType, string> = {
  regular: '正價',
  buy2get1: '買二送一',
  secondHalf: '第二件半價',
  buy1get1: '買一送一',
};

export function getUnitGroup(unit: UnitType): UnitGroup {
  if (unit === 'g' || unit === 'kg') return 'weight';
  if (unit === 'ml' || unit === 'L') return 'volume';
  return 'count';
}

function getBaseLabel(group: UnitGroup): string {
  if (group === 'weight') return '100g';
  if (group === 'volume') return '100ml';
  return '件';
}

function toBaseFactor(unit: UnitType): number {
  if (unit === 'kg' || unit === 'L') return 1000;
  return 1;
}

function getPromoMultiplier(promo: PromoType): { payCount: number; getCount: number } {
  switch (promo) {
    case 'buy2get1':
      return { payCount: 2, getCount: 3 };
    case 'secondHalf':
      return { payCount: 1.5, getCount: 2 };
    case 'buy1get1':
      return { payCount: 1, getCount: 2 };
    case 'regular':
    default:
      return { payCount: 1, getCount: 1 };
  }
}

export function evaluateProduct(input: ProductInput): ProductEvaluation {
  const group = getUnitGroup(input.unit);
  const unitLabel = `/ ${getBaseLabel(group)}`;
  const rawPrice = Number.isFinite(input.price) ? input.price : 0;
  const rawQty = Number.isFinite(input.quantity) ? input.quantity : 0;

  if (rawPrice <= 0 || rawQty <= 0) {
    return {
      valid: false,
      group,
      packCount: 0,
      totalCostCents: 0,
      totalCost: 0,
      baseQuantity: 0,
      unitPrice: 0,
      unitLabel,
    };
  }

  const priceCents = Math.round(rawPrice * 100);
  const { payCount, getCount } = getPromoMultiplier(input.promo);
  const totalCostCents = Math.round(priceCents * payCount);
  const singleBaseQty = rawQty * toBaseFactor(input.unit);
  const baseQuantity = singleBaseQty * getCount;

  const divisor = group === 'count' ? baseQuantity : baseQuantity / 100;
  const unitPrice = divisor > 0 ? Math.round((totalCostCents / divisor)) / 100 : 0;

  return {
    valid: true,
    group,
    packCount: getCount,
    totalCostCents,
    totalCost: totalCostCents / 100,
    baseQuantity,
    unitPrice,
    unitLabel,
  };
}

export function compareUnitPrices(a: ProductInput, b: ProductInput): UnitPriceComparison {
  const productA = evaluateProduct(a);
  const productB = evaluateProduct(b);

  if (!productA.valid || !productB.valid) {
    return {
      productA,
      productB,
      status: 'incomplete',
      cheaperPercent: 0,
      diffPerUnit: 0,
    };
  }

  if (productA.group !== productB.group) {
    return {
      productA,
      productB,
      status: 'incompatible',
      cheaperPercent: 0,
      diffPerUnit: 0,
    };
  }

  // 用未經四捨五入至小數點後兩位嘅高精度比較，避免極小單價誤差
  const aRate =
    productA.group === 'count'
      ? productA.totalCostCents / productA.baseQuantity
      : (productA.totalCostCents * 100) / productA.baseQuantity;
  const bRate =
    productB.group === 'count'
      ? productB.totalCostCents / productB.baseQuantity
      : (productB.totalCostCents * 100) / productB.baseQuantity;

  if (Math.abs(aRate - bRate) < 1e-6) {
    return {
      productA,
      productB,
      status: 'tie',
      cheaperPercent: 0,
      diffPerUnit: 0,
    };
  }

  if (aRate < bRate) {
    const pct = Math.round(((bRate - aRate) / bRate) * 1000) / 10;
    const diff = Math.round(Math.abs(bRate - aRate)) / 100;
    return {
      productA,
      productB,
      status: 'a-cheaper',
      cheaperPercent: pct,
      diffPerUnit: diff,
    };
  }

  const pct = Math.round(((aRate - bRate) / aRate) * 1000) / 10;
  const diff = Math.round(Math.abs(aRate - bRate)) / 100;
  return {
    productA,
    productB,
    status: 'b-cheaper',
    cheaperPercent: pct,
    diffPerUnit: diff,
  };
}
