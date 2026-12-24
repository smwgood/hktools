import { describe, it, expect } from 'vitest';
import { calcJpTaxFree } from './calc-jp-tax-free';

describe('calcJpTaxFree', () => {
  it('1. 剛好達標（10%）：含稅 ¥5,500 → 未稅 ¥5,000、稅 ¥500', () => {
    const res = calcJpTaxFree({
      amount10: 5500,
      amount8: 0,
      inputMode: 'tax-included',
      feeMode: 'none',
      feeValue: 0,
      jpyToHkdRate: 0.052,
    });

    expect(res.excluded10).toBe(5000);
    expect(res.tax10).toBe(500);
    expect(res.totalExcluded).toBe(5000);
    expect(res.totalTax).toBe(500);
    expect(res.totalIncluded).toBe(5500);
    expect(res.isEligible).toBe(true);
    expect(res.shortfallExcluded).toBe(0);
    expect(res.netRefundYen).toBe(500);
    expect(res.netRefundHkd).toBe(26);
  });

  it('2. 差 1 円唔達標（10%）：含稅 ¥5,499 → 未稅 ¥4,999、isEligible = false', () => {
    const res = calcJpTaxFree({
      amount10: 5499,
      amount8: 0,
      inputMode: 'tax-included',
      feeMode: 'none',
      feeValue: 0,
      jpyToHkdRate: 0.052,
    });

    expect(res.excluded10).toBe(4999);
    expect(res.tax10).toBe(500);
    expect(res.isEligible).toBe(false);
    expect(res.shortfallExcluded).toBe(1);
    expect(res.netRefundYen).toBe(0);
    expect(res.netRefundHkd).toBe(0);
  });

  it('3. 剛好達標（8%）：含稅 ¥5,400 → 未稅 ¥5,000、稅 ¥400', () => {
    const res = calcJpTaxFree({
      amount10: 0,
      amount8: 5400,
      inputMode: 'tax-included',
      feeMode: 'none',
      feeValue: 0,
      jpyToHkdRate: 0.05,
    });

    expect(res.excluded8).toBe(5000);
    expect(res.tax8).toBe(400);
    expect(res.isEligible).toBe(true);
    expect(res.shortfallExcluded).toBe(0);
    expect(res.netRefundYen).toBe(400);
    expect(res.netRefundHkd).toBe(20);
  });

  it('4. 混合稅率達標：10% 含稅 ¥3,300 + 8% 含稅 ¥2,160', () => {
    const res = calcJpTaxFree({
      amount10: 3300,
      amount8: 2160,
      inputMode: 'tax-included',
      feeMode: 'none',
      feeValue: 0,
      jpyToHkdRate: 0.052,
    });

    expect(res.excluded10).toBe(3000);
    expect(res.excluded8).toBe(2000);
    expect(res.totalExcluded).toBe(5000);
    expect(res.totalTax).toBe(460);
    expect(res.isEligible).toBe(true);
    expect(res.netRefundYen).toBe(460);
  });

  it('5. 百貨公司 1.55% 手續費：10% 未稅 ¥10,000', () => {
    const res = calcJpTaxFree({
      amount10: 10000,
      amount8: 0,
      inputMode: 'tax-excluded',
      feeMode: 'percent-of-excluded',
      feeValue: 1.55,
      jpyToHkdRate: 0.052,
    });

    expect(res.totalExcluded).toBe(10000);
    expect(res.totalTax).toBe(1000);
    expect(res.totalIncluded).toBe(11000);
    expect(res.feeYen).toBe(155);
    expect(res.netRefundYen).toBe(845);
    expect(res.effectiveRefundRate).toBe(7.68);
  });

  it('6. 空值／0／負數應視為 0，不可出現 NaN 或負數退稅額', () => {
    const res = calcJpTaxFree({
      amount10: -5000,
      amount8: Number.NaN,
      inputMode: 'tax-included',
      feeMode: 'fixed',
      feeValue: 1000,
      jpyToHkdRate: -0.05,
    });

    expect(res.totalExcluded).toBe(0);
    expect(res.totalTax).toBe(0);
    expect(res.isEligible).toBe(false);
    expect(res.shortfallExcluded).toBe(5000);
    expect(res.netRefundYen).toBe(0);
    expect(res.netRefundHkd).toBe(0);
    expect(res.effectiveRefundRate).toBe(0);
    expect(Number.isNaN(res.netRefundYen)).toBe(false);
  });

  it('支援 percent-of-tax 手續費模式與手續費高於稅額時保底為 0', () => {
    const res = calcJpTaxFree({
      amount10: 10000,
      amount8: 0,
      inputMode: 'tax-excluded',
      feeMode: 'percent-of-tax',
      feeValue: 20,
      jpyToHkdRate: 0.05,
    });
    expect(res.feeYen).toBe(200);
    expect(res.netRefundYen).toBe(800);

    const capped = calcJpTaxFree({
      amount10: 6000,
      amount8: 0,
      inputMode: 'tax-excluded',
      feeMode: 'fixed',
      feeValue: 9999,
      jpyToHkdRate: 0.05,
    });
    expect(capped.netRefundYen).toBe(0);
  });
});
