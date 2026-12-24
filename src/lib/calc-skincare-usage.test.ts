import { describe, it, expect } from 'vitest';
import { calcSkincareUsage } from './calc-skincare-usage';

describe('calcSkincareUsage', () => {
  it('30ml精華、每次0.5ml、早晚各1次 → 可用30日並計算每次成本', () => {
    const res = calcSkincareUsage({
      totalVolume: 30,
      totalPrice: 600,
      amountPerUse: 0.5,
      usesPerDay: 2,
      startDateIso: '2026-12-25',
    });
    expect(res.valid).toBe(true);
    expect(res.daysAvailable).toBe(30);
    expect(res.monthsApprox).toBe(1);
    expect(res.restockDateIso).toBe('2027-01-24');
    expect(res.costPerUse).toBe(10);
    expect(res.costPerMonth).toBe(600);
  });

  it('0或負數防錯與向下取整確認', () => {
    expect(
      calcSkincareUsage({
        totalVolume: 0,
        totalPrice: 300,
        amountPerUse: 1,
        usesPerDay: 1,
        startDateIso: '2026-12-25',
      }).valid
    ).toBe(false);

    const floorCheck = calcSkincareUsage({
      totalVolume: 50,
      totalPrice: 0,
      amountPerUse: 1.5,
      usesPerDay: 1,
      startDateIso: '2026-12-25',
    });
    // 50 / 1.5 = 33.33 -> 33完整日
    expect(floorCheck.daysAvailable).toBe(33);
    expect(floorCheck.costPerUse).toBe(0);
  });
});
