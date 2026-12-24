import { describe, it, expect } from 'vitest';
import { compareUnitPrices, evaluateProduct } from './calc-unit-price';

describe('calcUnitPrice', () => {
  it('支援唔同單位換算比較（750ml vs 1.2L）', () => {
    const res = compareUnitPrices(
      { price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' }
    );

    expect(res.productA.unitPrice).toBe(2);
    expect(res.productB.unitPrice).toBe(1.8);
    expect(res.status).toBe('b-cheaper');
    expect(res.cheaperPercent).toBe(10);
    expect(res.diffPerUnit).toBe(0.2);
  });

  it('支援優惠組合比較（買二送一 vs 第二件半價 vs 買一送一）', () => {
    const buy2get1 = evaluateProduct({
      price: 30,
      quantity: 500,
      unit: 'g',
      promo: 'buy2get1',
    });
    expect(buy2get1.totalCost).toBe(60);
    expect(buy2get1.baseQuantity).toBe(1500);
    expect(buy2get1.unitPrice).toBe(4);

    const res = compareUnitPrices(
      { price: 30, quantity: 500, unit: 'g', promo: 'buy2get1' },
      { price: 30, quantity: 500, unit: 'g', promo: 'secondHalf' }
    );
    expect(res.productB.totalCost).toBe(45);
    expect(res.productB.unitPrice).toBe(4.5);
    expect(res.status).toBe('a-cheaper');
    expect(res.cheaperPercent).toBe(11.1);

    const b1g1 = evaluateProduct({
      price: 20,
      quantity: 10,
      unit: 'pcs',
      promo: 'buy1get1',
    });
    expect(b1g1.totalCost).toBe(20);
    expect(b1g1.baseQuantity).toBe(20);
    expect(b1g1.unitPrice).toBe(1);
    expect(b1g1.unitLabel).toBe('/ 件');
  });

  it('0 / 空值 / 負數邊界處理，唔會出現 NaN 或除以零', () => {
    const res = compareUnitPrices(
      { price: 0, quantity: 500, unit: 'g', promo: 'regular' },
      { price: 20, quantity: Number.NaN, unit: 'g', promo: 'regular' }
    );
    expect(res.status).toBe('incomplete');
    expect(res.productA.valid).toBe(false);
    expect(res.productB.valid).toBe(false);
    expect(res.cheaperPercent).toBe(0);
    expect(Number.isNaN(res.productA.unitPrice)).toBe(false);
  });

  it('唔同類別單位（g vs ml）會標示無法直接比較', () => {
    const res = compareUnitPrices(
      { price: 20, quantity: 500, unit: 'g', promo: 'regular' },
      { price: 20, quantity: 500, unit: 'ml', promo: 'regular' }
    );
    expect(res.status).toBe('incompatible');
  });

  it('同價情況會回傳 tie', () => {
    const res = compareUnitPrices(
      { price: 10, quantity: 500, unit: 'g', promo: 'regular' },
      { price: 20, quantity: 1, unit: 'kg', promo: 'regular' }
    );
    expect(res.status).toBe('tie');
    expect(res.cheaperPercent).toBe(0);
  });
});
