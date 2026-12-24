import { describe, it, expect } from 'vitest';
import { convertWeight, convertUnitPrice, G_PER_CATTY } from './calc-weight';

describe('calcWeight', () => {
  it('1 司馬斤 = 16 司馬兩 = 604.78982 g', () => {
    const res = convertWeight(1, 'catty');
    expect(res).not.toBeNull();
    expect(res!.catty).toBe(1);
    expect(res!.tael).toBe(16);
    expect(res!.g).toBe(Math.round(G_PER_CATTY * 100) / 100);
    expect(res!.lb).toBe(1.333);
  });

  it('1 磅 = 16 安士 ≈ 453.59 g', () => {
    const res = convertWeight(1, 'lb');
    expect(res!.oz).toBe(16);
    expect(res!.g).toBe(453.59);
  });

  it('1 公斤換算司馬斤及磅', () => {
    const res = convertWeight(1, 'kg');
    expect(res!.g).toBe(1000);
    expect(res!.catty).toBe(1.653);
    expect(res!.lb).toBe(2.205);
  });

  it('單價換算：每斤 $60 折算每磅、每 100g、每兩', () => {
    const res = convertUnitPrice(60, 'per-catty');
    expect(res).not.toBeNull();
    expect(res!.perCatty).toBe(60);
    expect(res!.perTael).toBe(3.75);
    expect(res!.perLb).toBe(45);
    expect(res!.per100g).toBe(9.92);
    expect(res!.perKg).toBe(99.21);
  });

  it('0 / 負數 / NaN 邊界處理', () => {
    expect(convertWeight(0, 'catty')).toEqual({
      g: 0,
      kg: 0,
      lb: 0,
      oz: 0,
      catty: 0,
      tael: 0,
    });
    expect(convertWeight(-1, 'lb')).toBeNull();
    expect(convertWeight(Number.NaN, 'g')).toBeNull();
    expect(convertUnitPrice(-10, 'per-catty')).toBeNull();
    expect(convertUnitPrice(Number.NaN, 'per-lb')).toBeNull();
  });
});
