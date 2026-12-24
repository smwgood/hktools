export type PackWeightUnit = 'g' | 'kg';

export interface PackingItem {
  id: string;
  name: string;
  qty: number;
  unitWeight: number;
  unit: PackWeightUnit;
  packed: boolean;
}

export interface PackingWeightResult {
  caseWeightKg: number;
  itemsWeightKg: number;
  totalWeightKg: number;
  limitKg: number;
  remainingKg: number; // 正數代表剩餘可用;負數代表超重
  isOverweight: boolean;
  packedCount: number;
}

export const DEFAULT_PACKING_ITEMS: PackingItem[] = [
  { id: 'tee', name: '衫/T恤', qty: 4, unitWeight: 200, unit: 'g', packed: true },
  { id: 'pants', name: '褲/長褲', qty: 2, unitWeight: 450, unit: 'g', packed: true },
  { id: 'shoes', name: '替換波鞋', qty: 1, unitWeight: 0.8, unit: 'kg', packed: true },
  { id: 'charger', name: '充電器/尿袋', qty: 1, unitWeight: 350, unit: 'g', packed: true },
  { id: 'toiletry', name: '個人洗漱用品', qty: 1, unitWeight: 400, unit: 'g', packed: true },
];

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcPackingWeight(
  limitKg: number,
  caseWeightKg: number,
  items: PackingItem[]
): PackingWeightResult {
  const safeLimit = nonNeg(limitKg);
  const safeCase = nonNeg(caseWeightKg);

  let itemsGrams = 0;
  let packedCount = 0;

  (items || []).forEach((item) => {
    if (!item.packed) return;
    packedCount += 1;
    const q = nonNeg(item.qty);
    const w = nonNeg(item.unitWeight);
    const g = item.unit === 'kg' ? w * 1000 : w;
    itemsGrams += q * g;
  });

  const itemsWeightKg = round2(itemsGrams / 1000);
  const totalWeightKg = round2(safeCase + itemsGrams / 1000);
  const remainingKg = round2(safeLimit - totalWeightKg);

  return {
    caseWeightKg: round2(safeCase),
    itemsWeightKg,
    totalWeightKg,
    limitKg: round2(safeLimit),
    remainingKg,
    isOverweight: safeLimit > 0 && totalWeightKg > safeLimit,
    packedCount,
  };
}
