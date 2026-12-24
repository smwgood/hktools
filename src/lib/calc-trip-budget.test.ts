import { describe, it, expect } from 'vitest';
import { calcTripBudget } from './calc-trip-budget';

describe('calcTripBudget', () => {
  it('正常計算可動用總額、每日預算、外幣換算與剩餘金額', () => {
    const res = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      hkdToForeignRate: 19,
      expenses: [
        { id: '1', title: '拉麵', amount: 120 },
        { id: '2', title: '交通卡', amount: 380 },
      ],
    });

    expect(res.valid).toBe(true);
    expect(res.availableTotal).toBe(5000);
    expect(res.dailyBudget).toBe(1000);
    expect(res.spentTotal).toBe(500);
    expect(res.remainingTotal).toBe(4500);
    expect(res.dailyBudgetForeign).toBe(19000);
    expect(res.remainingForeign).toBe(85500);
    expect(res.isFixedOverBudget).toBe(false);
    expect(res.isOverSpent).toBe(false);
  });

  it('固定開支大於總預算時清晰標示', () => {
    const res = calcTripBudget({
      totalBudget: 4000,
      fixedCost: 5500,
      days: 4,
      hkdToForeignRate: 0,
      expenses: [],
    });
    expect(res.valid).toBe(true);
    expect(res.isFixedOverBudget).toBe(true);
    expect(res.availableTotal).toBe(-1500);
    expect(res.dailyBudget).toBe(-375);
  });

  it('日數為 0 或負數防除零錯誤', () => {
    const zero = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 2000,
      days: 0,
      hkdToForeignRate: 19,
      expenses: [],
    });
    expect(zero.valid).toBe(false);
    expect(zero.error).toContain('大於 0');
    expect(Number.isFinite(zero.dailyBudget)).toBe(true);

    const neg = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 2000,
      days: -3,
      hkdToForeignRate: 19,
      expenses: [],
    });
    expect(neg.valid).toBe(false);
  });
});
