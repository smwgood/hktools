import { describe, it, expect } from 'vitest';
import { calcAcBtu } from './calc-ac-btu';

describe('calcAcBtu', () => {
  it('標準 100 平方呎房間（無西斜、無頂樓、2 人）→ 估算 3/4 匹左右', () => {
    const res = calcAcBtu({
      area: 100,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: false,
      topFloor: false,
      people: 2,
    });

    expect(res.valid).toBe(true);
    expect(res.areaSqft).toBe(100);
    expect(res.recommendedBtu).toBe(7500);
    expect(res.suggestedHpLabel).toBe('3/4 匹');
    expect(res.minBtu).toBeLessThanOrEqual(res.recommendedBtu);
    expect(res.maxBtu).toBeGreaterThanOrEqual(res.recommendedBtu);
  });

  it('勾選西斜與頂樓後 BTU 應正確增加', () => {
    const normal = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: false,
      topFloor: false,
      people: 2,
    });
    const west = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: true,
      topFloor: false,
      people: 2,
    });
    const westAndTop = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: true,
      topFloor: true,
      people: 2,
    });

    expect(west.recommendedBtu).toBeGreaterThan(normal.recommendedBtu);
    expect(westAndTop.recommendedBtu).toBeGreaterThan(west.recommendedBtu);
  });

  it('支援平方米輸入及額外人數加成', () => {
    const sqm = calcAcBtu({
      area: 20,
      areaUnit: 'sqm',
      ceiling: 'high',
      westFacing: false,
      topFloor: false,
      people: 5,
    });
    expect(sqm.valid).toBe(true);
    expect(sqm.areaSqft).toBe(215.3);
    expect(sqm.recommendedBtu).toBeGreaterThan(15000);
  });

  it('0 / 負數 / NaN 及極大面積邊界處理', () => {
    expect(
      calcAcBtu({
        area: 0,
        areaUnit: 'sqft',
        ceiling: 'standard',
        westFacing: false,
        topFloor: false,
        people: 1,
      }).valid
    ).toBe(false);

    expect(
      calcAcBtu({
        area: -50,
        areaUnit: 'sqft',
        ceiling: 'standard',
        westFacing: false,
        topFloor: false,
        people: 1,
      }).valid
    ).toBe(false);

    expect(
      calcAcBtu({
        area: Number.NaN,
        areaUnit: 'sqft',
        ceiling: 'standard',
        westFacing: false,
        topFloor: false,
        people: 1,
      }).valid
    ).toBe(false);

    const huge = calcAcBtu({
      area: 600,
      areaUnit: 'sqft',
      ceiling: 'extra-high',
      westFacing: true,
      topFloor: true,
      people: 10,
    });
    expect(huge.valid).toBe(true);
    expect(huge.suggestedHpLabel).toContain('3 匹以上');
  });
});
