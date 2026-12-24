import { describe, it, expect } from 'vitest';
import { compareBeautyOptions } from './calc-beauty-unit-price';

describe('calcBeautyUnitPrice', () => {
  it('按每ml實付價由平至貴排序並標出最抵選項', () => {
    const res = compareBeautyOptions([
      { id: '1', name: '30ml正裝', volumePerUnit: 30, count: 1, price: 600, discountPercent: 0, fxRate: 1 }, // $20/ml
      { id: '2', name: '50ml加大裝', volumePerUnit: 50, count: 1, price: 800, discountPercent: 10, fxRate: 1 }, // $14.4/ml
      { id: '3', name: '日本15ml x 2套裝', volumePerUnit: 15, count: 2, price: 10000, discountPercent: 0, fxRate: 0.05 }, // $16.67/ml
    ]);

    expect(res[0].id).toBe('2');
    expect(res[0].isBest).toBe(true);
    expect(res[0].pricePerMl).toBe(14.4);
    expect(res[0].diffPercentFromBest).toBe(0);

    expect(res[1].id).toBe('3');
    expect(res[1].totalVolume).toBe(30);
    expect(res[1].finalPriceHkd).toBe(500);

    expect(res[2].id).toBe('1');
    expect(res[2].diffPercentFromBest).toBe(38.9);
  });

  it('0或負數容量防除零及100%折扣邊界處理', () => {
    const res = compareBeautyOptions([
      { id: 'bad1', name: '零容量', volumePerUnit: 0, count: 1, price: 300, discountPercent: 0, fxRate: 1 },
      { id: 'bad2', name: '負容量', volumePerUnit: -30, count: 1, price: 300, discountPercent: 0, fxRate: 1 },
      { id: 'bad3', name: '全免', volumePerUnit: 30, count: 1, price: 300, discountPercent: 100, fxRate: 1 },
      { id: 'ok', name: '正常', volumePerUnit: 30, count: 1, price: 300, discountPercent: 0, fxRate: 1 },
    ]);

    expect(res[0].id).toBe('ok');
    expect(res[0].isBest).toBe(true);
    expect(res[1].valid).toBe(false);
    expect(res[2].valid).toBe(false);
    expect(res[3].valid).toBe(false);
    expect(Number.isNaN(res[1].pricePerMl)).toBe(false);
  });
});
