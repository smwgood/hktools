import { describe, it, expect } from 'vitest';
import { calcAppliancePower, calcMeterDiff } from './calc-power-estimator';

describe('calcPowerEstimator', () => {
  it('電器耗電估算：1000W 每日開 5 小時、30 日、每度 $1.5', () => {
    const res = calcAppliancePower({
      watts: 1000,
      hoursPerDay: 5,
      daysPerMonth: 30,
      ratePerKwh: 1.5,
    });
    expect(res.valid).toBe(true);
    expect(res.dailyKwh).toBe(5);
    expect(res.monthlyKwh).toBe(150);
    expect(res.dailyCost).toBe(7.5);
    expect(res.monthlyCost).toBe(225);
  });

  it('0 / 負數防錯', () => {
    const res = calcAppliancePower({
      watts: 0,
      hoursPerDay: -3,
      daysPerMonth: 30,
      ratePerKwh: 1.5,
    });
    expect(res.valid).toBe(false);
    expect(res.monthlyCost).toBe(0);
  });

  it('抄錶度數相減正常與本期細過上期防錯', () => {
    const ok = calcMeterDiff({
      previousReading: 1200.5,
      currentReading: 1450.75,
      ratePerKwh: 1.4,
    });
    expect(ok.valid).toBe(true);
    expect(ok.usedKwh).toBe(250.25);
    expect(ok.estimatedCost).toBe(350.35);

    const bad = calcMeterDiff({
      previousReading: 1500,
      currentReading: 1200,
      ratePerKwh: 1.4,
    });
    expect(bad.valid).toBe(false);
    expect(bad.error).toContain('細過');
    expect(bad.usedKwh).toBe(0);

    const neg = calcMeterDiff({
      previousReading: -10,
      currentReading: 100,
      ratePerKwh: 1.4,
    });
    expect(neg.valid).toBe(false);
  });
});
