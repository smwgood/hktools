import { describe, it, expect } from 'vitest';
import { calcSplitBill, buildSplitBillSummary } from './calc-split-bill';

describe('calcSplitBill', () => {
  it('正常平分（唔加一、唔進位）', () => {
    const res = calcSplitBill({
      subtotal: 600,
      people: 4,
      hasServiceCharge: false,
      rounding: 'none',
    });

    expect(res.subtotal).toBe(600);
    expect(res.serviceCharge).toBe(0);
    expect(res.total).toBe(600);
    expect(res.perPerson).toBe(150);
    expect(res.diff).toBe(0);
  });

  it('支援加一服務費（避開浮點誤差）', () => {
    const res = calcSplitBill({
      subtotal: 19.99,
      people: 2,
      hasServiceCharge: true,
      rounding: 'none',
    });

    expect(res.subtotalCents).toBe(1999);
    expect(res.serviceChargeCents).toBe(200);
    expect(res.totalCents).toBe(2199);
    expect(res.perPersonCents).toBe(1100);
  });

  it('除唔盡時支援進位至 $1 及進位至 $5', () => {
    const ceil1 = calcSplitBill({
      subtotal: 1000,
      people: 3,
      hasServiceCharge: false,
      rounding: 'ceil-1',
    });
    expect(ceil1.perPerson).toBe(334);
    expect(ceil1.collectedTotal).toBe(1002);
    expect(ceil1.diff).toBe(2);

    const ceil5 = calcSplitBill({
      subtotal: 1000,
      people: 3,
      hasServiceCharge: false,
      rounding: 'ceil-5',
    });
    expect(ceil5.perPerson).toBe(335);
    expect(ceil5.collectedTotal).toBe(1005);
    expect(ceil5.diff).toBe(5);
  });

  it('0、負數、空值及人數少於 1 嘅邊界處理', () => {
    const res = calcSplitBill({
      subtotal: -100,
      people: 0,
      hasServiceCharge: true,
      rounding: 'ceil-5',
    });

    expect(res.people).toBe(1);
    expect(res.total).toBe(0);
    expect(res.perPerson).toBe(0);
    expect(res.diff).toBe(0);

    const nanRes = calcSplitBill({
      subtotal: Number.NaN,
      people: Number.NaN,
      hasServiceCharge: false,
      rounding: 'none',
    });
    expect(nanRes.people).toBe(1);
    expect(nanRes.total).toBe(0);
  });

  it('產生可複製嘅分帳明細文字', () => {
    const res = calcSplitBill({
      subtotal: 1000,
      people: 3,
      hasServiceCharge: true,
      rounding: 'ceil-5',
    });
    const text = buildSplitBillSummary(res, true, 'ceil-5');
    expect(text).toContain('AA 制夾錢明細');
    expect(text).toContain('加一服務費');
    expect(text).toContain('進位至 $5');
    expect(text).toContain('$370');
  });
});
