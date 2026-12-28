import { describe, expect, it } from 'vitest';
import { calcSalaryPercent, formatSalaryPercent } from './calc-salary-percent';

describe('calcSalaryPercent', () => {
  it('calculates raise percentage and annual difference accurately', () => {
    const res = calcSalaryPercent({ mode: 'compare', oldMonthly: 20000, newMonthly: 21000 });
    expect(res.valid).toBe(true);
    expect(res.changePct).toBeCloseTo(5, 6);
    expect(res.diffMonthly).toBe(1000);
    expect(res.oldBaseAnnual).toBe(240000);
    expect(res.newBaseAnnual).toBe(252000);
    expect(res.baseAnnualDiff).toBe(12000);
    expect(formatSalaryPercent(res.changePct)).toBe('+5%');
  });

  it('calculates pay cut accurately and handles +10% then -10% asymmetry', () => {
    const up = calcSalaryPercent({ mode: 'percent', oldMonthly: 20000, changePct: 10 });
    expect(up.valid).toBe(true);
    expect(up.newMonthly).toBe(22000);
    expect(formatSalaryPercent(up.changePct)).toBe('+10%');

    const down = calcSalaryPercent({ mode: 'percent', oldMonthly: up.newMonthly, changePct: -10 });
    expect(down.valid).toBe(true);
    expect(down.newMonthly).toBe(19800);
    expect(down.diffMonthly).toBe(-2200);
    expect(formatSalaryPercent(down.changePct)).toBe('-10%');
  });

  it('calculates double pay and bonus amortized monthly', () => {
    const res = calcSalaryPercent({
      mode: 'compare',
      oldMonthly: 20000,
      newMonthly: 24000,
      doublePayMonths: 1,
      oldBonus: 20000,
      newBonus: 36000,
    });
    expect(res.valid).toBe(true);
    expect(res.hasExtras).toBe(true);
    expect(res.oldTotalAnnual).toBe(20000 * 13 + 20000);
    expect(res.newTotalAnnual).toBe(24000 * 13 + 36000);
    expect(res.totalAnnualDiff).toBe(68000);
    expect(res.doublePayMonthlyAvg).toBe(2000);
    expect(res.newBonusMonthlyAvg).toBe(3000);
    expect(res.newTotalMonthlyAvg).toBe(29000);
  });

  it('formats integer percentages without decimals and non-integers up to 2 decimals', () => {
    expect(formatSalaryPercent(10)).toBe('+10%');
    expect(formatSalaryPercent(-5)).toBe('-5%');
    expect(formatSalaryPercent(0)).toBe('0%');
    expect(formatSalaryPercent(-0)).toBe('0%');
    expect(formatSalaryPercent(6.6666)).toBe('+6.67%');
    expect(formatSalaryPercent(12.5)).toBe('+12.5%');
  });

  it('rejects invalid old salary, negative new salary, and percentage below -100%', () => {
    expect(calcSalaryPercent({ mode: 'compare', oldMonthly: 0, newMonthly: 20000 }).valid).toBe(false);
    expect(calcSalaryPercent({ mode: 'compare', oldMonthly: null, newMonthly: 20000 }).valid).toBe(false);
    expect(calcSalaryPercent({ mode: 'compare', oldMonthly: 20000, newMonthly: -500 }).valid).toBe(false);
    expect(calcSalaryPercent({ mode: 'percent', oldMonthly: 20000, changePct: -101 }).valid).toBe(false);
  });
});
