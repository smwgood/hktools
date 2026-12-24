import { describe, it, expect } from 'vitest';
import { convertCurrency, calcFxCheckout } from './calc-fx';

describe('calcFx', () => {
  it('雙向換算與自訂匯率即時生效', () => {
    expect(convertCurrency(10000, 0.052, 1)).toBe(520);
    expect(convertCurrency(520, 1, 0.052)).toBe(10000);
    // 自訂匯率：1 JPY = 0.05 HKD
    expect(convertCurrency(10000, 0.05, 1)).toBe(500);
  });

  it('多筆外幣加總、折扣與手續費計算準確', () => {
    const res = calcFxCheckout({
      items: [
        { id: '1', label: '藥妝', amount: 6000 },
        { id: '2', label: '手信', amount: 4000 },
      ],
      rateToHkd: 0.05,
      discountPercent: 10,
      cardFeePercent: 2,
    });
    // subtotal=10000, -10%=9000, *0.05=HKD 450, +2% fee=HKD 9 -> HKD 459, avg=229.5
    expect(res.valid).toBe(true);
    expect(res.itemCount).toBe(2);
    expect(res.subtotalForeign).toBe(10000);
    expect(res.discountForeign).toBe(1000);
    expect(res.afterDiscountForeign).toBe(9000);
    expect(res.totalHkdBeforeFee).toBe(450);
    expect(res.feeHkd).toBe(9);
    expect(res.totalHkd).toBe(459);
    expect(res.avgHkdPerItem).toBe(229.5);
  });

  it('0或負數防錯', () => {
    expect(convertCurrency(0, 0.05, 1)).toBe(0);
    expect(convertCurrency(-100, 0.05, 1)).toBe(0);
    expect(convertCurrency(100, 0, 1)).toBe(0);

    const empty = calcFxCheckout({
      items: [{ id: '1', label: '壞項', amount: -50 }],
      rateToHkd: 0.05,
      discountPercent: 0,
      cardFeePercent: 0,
    });
    expect(empty.valid).toBe(false);
    expect(empty.totalHkd).toBe(0);
  });
});
