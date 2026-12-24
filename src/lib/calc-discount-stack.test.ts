import { describe, it, expect } from 'vitest';
import { calcDiscountStack } from './calc-discount-stack';

describe('calcDiscountStack', () => {
  it('滿減疊加+多重折數+現金券計算準確', () => {
    const res = calcDiscountStack({
      originalPrice: 1000,
      thresholdAmount: 500,
      thresholdOff: 50,
      stackThreshold: true,
      discount1Fold: 85,
      discount2Fold: 95,
      discount3Fold: 100,
      couponOff: 20,
    });
    // 1000 - 100 = 900 -> *0.85 = 765 -> *0.95 = 726.75 -> -20 = 706.75
    expect(res.valid).toBe(true);
    expect(res.thresholdDeduction).toBe(100);
    expect(res.finalPrice).toBe(706.75);
    expect(res.savedAmount).toBe(293.25);
    expect(res.savedPercent).toBe(29.33);
    expect(res.effectiveFold).toBe(7.1);
  });

  it('未達滿減門檻及支援輸入8.5折格式', () => {
    const res = calcDiscountStack({
      originalPrice: 400,
      thresholdAmount: 500,
      thresholdOff: 50,
      stackThreshold: false,
      discount1Fold: 8.5,
      discount2Fold: 0,
      discount3Fold: 0,
      couponOff: 0,
    });
    expect(res.thresholdDeduction).toBe(0);
    expect(res.finalPrice).toBe(340);
  });

  it('折實價防變負數與0/負數防錯', () => {
    const clamped = calcDiscountStack({
      originalPrice: 100,
      thresholdAmount: 50,
      thresholdOff: 200,
      stackThreshold: false,
      discount1Fold: 100,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 500,
    });
    expect(clamped.finalPrice).toBe(0);
    expect(clamped.savedAmount).toBe(100);

    expect(
      calcDiscountStack({
        originalPrice: 0,
        thresholdAmount: 0,
        thresholdOff: 0,
        stackThreshold: false,
        discount1Fold: 90,
        discount2Fold: 0,
        discount3Fold: 0,
        couponOff: 0,
      }).valid
    ).toBe(false);
  });
});
