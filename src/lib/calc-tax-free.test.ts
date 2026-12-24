import { describe, it, expect } from 'vitest';
import { calcTaxFree } from './calc-tax-free';

describe('calcTaxFree', () => {
  it('未達門檻時顯示仲差幾多且退稅為0', () => {
    const res = calcTaxFree({
      spendForeign: 4000,
      thresholdForeign: 5500,
      taxRatePercent: 10,
      feePercent: 1.55,
      rateToHkd: 0.052,
    });
    expect(res.valid).toBe(true);
    expect(res.isEligible).toBe(false);
    expect(res.shortfallForeign).toBe(1500);
    expect(res.netRefundForeign).toBe(0);
    expect(res.netRefundHkd).toBe(0);
  });

  it('剛好達門檻且扣除手續費計算準確', () => {
    const res = calcTaxFree({
      spendForeign: 11000,
      thresholdForeign: 5500,
      taxRatePercent: 10,
      feePercent: 1,
      rateToHkd: 0.05,
    });
    // grossTax = 1000, fee = 110, netRefund = 890
    expect(res.isEligible).toBe(true);
    expect(res.shortfallForeign).toBe(0);
    expect(res.grossTaxForeign).toBe(1000);
    expect(res.feeForeign).toBe(110);
    expect(res.netRefundForeign).toBe(890);
    expect(res.netRefundHkd).toBe(44.5);
    expect(res.effectivePriceForeign).toBe(10110);
  });

  it('0或負數防錯', () => {
    const res = calcTaxFree({
      spendForeign: 0,
      thresholdForeign: 2000,
      taxRatePercent: -5,
      feePercent: -1,
      rateToHkd: 0.2,
    });
    expect(res.valid).toBe(false);
    expect(res.netRefundForeign).toBe(0);
    expect(res.shortfallForeign).toBe(2000);
  });
});
