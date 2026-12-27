import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  APPLIANCE_PRESETS,
  DEFAULT_EXAMPLE_RATE,
  DEFAULT_STANDBY_ITEMS,
  calcAppliancePower,
  calcBillAverageRate,
  calcMeterDiff,
  calcStandbyAnnual,
  getAcDutySuggestion,
} from './calc-power-estimator';

describe('calcPowerEstimator', () => {
  it('電器耗電估算與例子價/自訂單價標示', () => {
    const ex = calcAppliancePower({
      watts: 1000,
      hoursPerDay: 5,
      daysPerMonth: 30,
      ratePerKwh: DEFAULT_EXAMPLE_RATE,
    });
    expect(ex.valid).toBe(true);
    expect(ex.dailyKwh).toBe(5);
    expect(ex.monthlyKwh).toBe(150);
    expect(ex.monthlyCost).toBe(225);
    expect(ex.isExampleRate).toBe(true);
    expect(ex.rateLabel).toContain('以例子價估算');

    const custom = calcAppliancePower({
      watts: 1000,
      hoursPerDay: 5,
      daysPerMonth: 30,
      ratePerKwh: 1.8,
    });
    expect(custom.isExampleRate).toBe(false);
    expect(custom.rateLabel).toContain('按自訂單價估算');
  });

  it('實際運轉比例(%)及冷氣變頻/定頻建議', () => {
    expect(getAcDutySuggestion(true, 'summer')).toBe(55);
    expect(getAcDutySuggestion(false, 'summer')).toBe(75);
    const res = calcAppliancePower({
      watts: 1000,
      hoursPerDay: 10,
      daysPerMonth: 30,
      ratePerKwh: 1.5,
      dutyCyclePct: 50,
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveWatts).toBe(500);
    expect(res.dailyKwh).toBe(5);
    expect(res.monthlyKwh).toBe(150);
  });

  it('帳單平均價計算準確', () => {
    expect(calcBillAverageRate(450, 300)).toEqual({ valid: true, avgRate: 1.5 });
    expect(calcBillAverageRate(500, 0).valid).toBe(false);
  });

  it('待機全年耗電加總正確(W×24×365÷1,000)', () => {
    const res = calcStandbyAnnual(DEFAULT_STANDBY_ITEMS, 1.5);
    // 6*1 + 10*1 + 0.5*2 + 3*1 = 20W -> 20*24*365/1000 = 175.2 kWh -> $262.8
    expect(res.valid).toBe(true);
    expect(res.totalWatts).toBe(20);
    expect(res.totalItems).toBe(5);
    expect(res.annualKwh).toBe(175.2);
    expect(res.annualCost).toBe(262.8);
  });

  it('驗證警告：每日超過24小時、0/負數功率、日數異常', () => {
    expect(calcAppliancePower({ watts: 1000, hoursPerDay: 25, daysPerMonth: 30, ratePerKwh: 1.5 }).valid).toBe(false);
    expect(calcAppliancePower({ watts: 1000, hoursPerDay: 25, daysPerMonth: 30, ratePerKwh: 1.5 }).error).toContain('24小時');
    expect(calcAppliancePower({ watts: 0, hoursPerDay: 5, daysPerMonth: 30, ratePerKwh: 1.5 }).valid).toBe(false);
    expect(calcAppliancePower({ watts: 1000, hoursPerDay: 5, daysPerMonth: 0, ratePerKwh: 1.5 }).valid).toBe(false);
    expect(calcAppliancePower({ watts: 1000, hoursPerDay: 5, daysPerMonth: 400, ratePerKwh: 1.5 }).valid).toBe(false);
  });

  it('抄錶度數相減正常與本期倒退(細過上期)提示且唔出負數', () => {
    const ok = calcMeterDiff({ previousReading: 1200.5, currentReading: 1450.75, ratePerKwh: 1.4 });
    expect(ok.valid).toBe(true);
    expect(ok.usedKwh).toBe(250.25);
    expect(ok.estimatedCost).toBe(350.35);

    const bad = calcMeterDiff({ previousReading: 1500, currentReading: 1200, ratePerKwh: 1.4 });
    expect(bad.valid).toBe(false);
    expect(bad.error).toContain('細過上期度數');
    expect(bad.error).toContain('小數點');
    expect(bad.usedKwh).toBe(0);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/power-estimator.astro'), 'utf8');
    expect(page).toContain('ac-btu');
    expect(page).toContain("qInp.dataset.stepper = '1'");
    expect(APPLIANCE_PRESETS.some((p) => p.label.includes('抽濕機(回南天)'))).toBe(true);
  });
});
