import { describe, it, expect } from 'vitest';
import { calcFxShopping } from './calc-fx-shopping';

describe('calcFxShopping', () => {
  it('正常計算日圓貨價 + 港幣運費 + 1.95% 手續費並對比本地價', () => {
    const res = calcFxShopping({
      itemPriceForeign: 10000,
      fxRate: 0.052,
      shippingCost: 50,
      shippingCurrency: 'hkd',
      cardFeePercent: 1.95,
      localPriceHkd: 700,
    });

    expect(res.valid).toBe(true);
    expect(res.itemHkd).toBe(520);
    expect(res.shippingHkd).toBe(50);
    expect(res.feeHkd).toBe(10.14);
    expect(res.totalHkd).toBe(580.14);
    expect(res.hasLocalCompare).toBe(true);
    expect(res.savingsHkd).toBe(119.86);
    expect(res.savingsPercent).toBe(17.1);
  });

  it('支援 0% 免手續費及本地價低於實付價（顯示負數慳額）', () => {
    const res = calcFxShopping({
      itemPriceForeign: 100,
      fxRate: 7.8,
      shippingCost: 10,
      shippingCurrency: 'foreign',
      cardFeePercent: 0,
      localPriceHkd: 800,
    });

    expect(res.itemHkd).toBe(780);
    expect(res.shippingHkd).toBe(78);
    expect(res.feeHkd).toBe(0);
    expect(res.totalHkd).toBe(858);
    expect(res.savingsHkd).toBe(-58);
    expect(res.savingsPercent).toBe(-7.2);
  });

  it('0 / 負數防錯', () => {
    const res = calcFxShopping({
      itemPriceForeign: 0,
      fxRate: -0.05,
      shippingCost: 20,
      shippingCurrency: 'hkd',
      cardFeePercent: 1.95,
      localPriceHkd: 0,
    });
    expect(res.valid).toBe(false);
    expect(res.totalHkd).toBe(0);
    expect(res.hasLocalCompare).toBe(false);
  });
});
