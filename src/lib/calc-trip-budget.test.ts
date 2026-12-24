import { describe, it, expect } from 'vitest';
import { calcTripBudget } from './calc-trip-budget';

describe('calcTripBudget', () => {
  it('正常計算可動用總額、每日平均、外幣換算及剩餘預算', () => {
    const res = calcTripBudget({
      totalBudgetHkd: 10000,
      fixedCostHkd: 4000,
      days: 5,
      hkdToForeignRate: 19,
      expenses: [
        { id: '1', label: '拉麵', amountHkd: 120 },
        { id: '2', label: '交通卡', amountHkd: 380 },
      ],
    });
    expect(res.valid).toBe(true);
    expect(res.isOverFixed).toBe(false);
    expect(res.availableHkd).toBe(6000);
    expect(res.dailyBudgetHkd).toBe(1200);
    expect(res.dailyBudgetForeign).toBe(22800);
    expect(res.spentHkd).toBe(500);
    expect(res.remainingHkd).toBe(5500);
    expect(res.remainingForeign).toBe(104500);
  });

  it('日數為 0 或負數防除零', () => {
    const res = calcTripBudget({
      totalBudgetHkd: 5000,
      fixedCostHkd: 1000,
      days: 0,
      hkdToForeignRate: 19,
      expenses: [],
    });
    expect(res.valid).toBe(false);
    expect(res.dailyBudgetHkd).toBe(0);
    expect(Number.isFinite(res.dailyBudgetHkd)).toBe(true);
  });

  it('固定開支大於總預算時標示 isOverFixed', () => {
    const res = calcTripBudget({
      totalBudgetHkd: 3000,
      fixedCostHkd: 4500,
      days: 3,
      hkdToForeignRate: 1,
      expenses: [],
    });
    expect(res.valid).toBe(true);
    expect(res.isOverFixed).toBe(true);
    expect(res.availableHkd).toBe(-1500);
    expect(res.dailyBudgetHkd).toBe(-500);
  });
});
