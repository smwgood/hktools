import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
    expect(res.thresholdShortfall).toBe(100);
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
      }).valid,
    ).toBe(false);
  });

  it('順序切換與門檻基數改變會反映喺結果', () => {
    const thFirst = calcDiscountStack({
      originalPrice: 1000,
      thresholdAmount: 500,
      thresholdOff: 100,
      stackThreshold: false,
      discount1Fold: 80,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 0,
      orderPreset: 'threshold_fold_coupon',
      thresholdBase: 'original',
    });
    // (1000 - 100) * 0.8 = 720
    expect(thFirst.finalPrice).toBe(720);

    const foldFirst = calcDiscountStack({
      originalPrice: 1000,
      thresholdAmount: 500,
      thresholdOff: 100,
      stackThreshold: false,
      discount1Fold: 80,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 0,
      orderPreset: 'fold_threshold_coupon',
      thresholdBase: 'after_fold',
    });
    // 1000 * 0.8 - 100 = 700
    expect(foldFirst.finalPrice).toBe(700);
    expect(foldFirst.orderLabel).toBe('折數→滿減→用券');
  });

  it('買一送一與第二件折扣及每件平均價', () => {
    const bogo = calcDiscountStack({
      originalPrice: 100,
      thresholdAmount: 0,
      thresholdOff: 0,
      stackThreshold: false,
      discount1Fold: 100,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 0,
      multiBuyMode: 'buy_x_get_y',
      quantity: 2,
      buyX: 1,
      freeY: 1,
    });
    expect(bogo.multiBuyDeduction).toBe(100);
    expect(bogo.finalPrice).toBe(100);
    expect(bogo.avgPerItem).toBe(50);
    expect(bogo.effectiveFold).toBe(5);
  });

  it('券額未用盡警告唔找續，同商品券/運費券分開', () => {
    const res = calcDiscountStack({
      originalPrice: 120,
      thresholdAmount: 0,
      thresholdOff: 0,
      stackThreshold: false,
      discount1Fold: 100,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 200,
      shippingFee: 40,
      shippingCouponOff: 15,
    });
    expect(res.goodsFinalPrice).toBe(0);
    expect(res.couponUnusedAmount).toBe(80);
    expect(res.shippingPayable).toBe(25);
    expect(res.finalPrice).toBe(25);
  });

  it('信用卡/電子錢包回贈分開顯示，絕對唔扣入收銀實付', () => {
    const res = calcDiscountStack({
      originalPrice: 1000,
      thresholdAmount: 0,
      thresholdOff: 0,
      stackThreshold: false,
      discount1Fold: 90,
      discount2Fold: 100,
      discount3Fold: 100,
      couponOff: 0,
      rebateRatePercent: 5,
      rebateCap: 30,
      rebateMinSpend: 500,
    });
    expect(res.finalPrice).toBe(900); // 收銀實付不變
    expect(res.rebateEligible).toBe(true);
    expect(res.estimatedRebate).toBe(30); // 上限$30
    expect(res.netCostAfterRebate).toBe(870);
  });

  it('discount-stack頁面檢查:相關工具與分工提示', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/discount-stack.astro'), 'utf8');
    expect(page).toContain("relatedToolIds={['unit-price', 'volumetric-weight', 'split-bill']}");
    expect(page).toContain('按門檻倍數重複減');
    expect(page).toContain('收銀實付');
    expect(page).toContain('預計回贈');
    expect(page).toContain('回贈後淨成本');
  });
});
