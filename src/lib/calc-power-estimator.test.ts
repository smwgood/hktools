import { describe, it, expect } from 'vitest';
import { calcAppliancePower, calcMeterReading } from './calc-power-estimator';

describe('calcPowerEstimator', () => {
  it('電器耗電估算：1000W 每日 2 小時、每月 30 日、每度 $1.5', () => {
    const res = calcAppliancePower({
      watts: 1000,
      hoursPerDay: 2,
      daysPerMonth: 30,
      ratePerKwh: 1.5,
    });
    expect(res.valid).toBe(true);
    expect(res.dailyKwh).toBe(2);
    expect(res.monthlyKwh).toBe(60);
    expect(res.dailyCost).toBe(3);
    expect(res.monthlyCost).toBe(90);
  });

  it('0 / 負數功率防錯', () => {
    const zero = calcAppliancePower({ watts: 0, hoursPerDay: 5, daysPerMonth: 30, ratePerKwh: 1.5 });
    expect(zero.valid).toBe(false);
    expect(zero.monthlyCost).toBe(0);

    const neg = calcAppliancePower({ watts: -500, hoursPerDay: 5, daysPerMonth: 30, ratePerKwh: 1.5 });
    expect(neg.valid).toBe(false);
  });

  it('抄錶度數相減正常計算與本期小於上期防錯', () => {
    const ok = calcMeterReading({
      previousReading: 1200.5,
      currentReading: 1450.75,
      ratePerKwh: 1.5,
    });
    expect(ok.valid).toBe(true);
    expect(ok.usedKwh).toBe(250.25);
    expect(ok.estimatedCost).toBe(375.38);

    const invalid = calcMeterReading({
      previousReading: 1500,
      currentReading: 1200,
      ratePerKwh: 1.5,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toContain('小於');

    const neg = calcMeterReading({
      previousReading: -10,
      currentReading: 100,
      ratePerKwh: 1.5,
    });
    expect(neg.valid).toBe(false);
  });
});
