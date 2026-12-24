import { describe, it, expect } from 'vitest';
import { calcPackingWeight } from './calc-packing-weight';

describe('calcPackingWeight', () => {
  it('計算空喼加已打包物品總重與超重提示', () => {
    const res = calcPackingWeight(7, 2.5, [
      { id: '1', name: '衫', qty: 5, unitWeight: 200, unit: 'g', packed: true }, // 1 kg
      { id: '2', name: '波鞋', qty: 1, unitWeight: 1, unit: 'kg', packed: true }, // 1 kg
      { id: '3', name: '未打包', qty: 2, unitWeight: 500, unit: 'g', packed: false },
    ]);
    expect(res.itemsWeightKg).toBe(2);
    expect(res.totalWeightKg).toBe(4.5);
    expect(res.remainingKg).toBe(2.5);
    expect(res.isOverweight).toBe(false);
    expect(res.packedCount).toBe(2);

    const over = calcPackingWeight(7, 4, [
      { id: '1', name: '雜物', qty: 1, unitWeight: 4, unit: 'kg', packed: true },
    ]);
    expect(over.totalWeightKg).toBe(8);
    expect(over.remainingKg).toBe(-1);
    expect(over.isOverweight).toBe(true);
  });

  it('空清單及0/負數防錯', () => {
    const empty = calcPackingWeight(20, -2, []);
    expect(empty.caseWeightKg).toBe(0);
    expect(empty.totalWeightKg).toBe(0);
    expect(empty.remainingKg).toBe(20);
    expect(empty.packedCount).toBe(0);
  });
});
