import { describe, it, expect } from 'vitest';
import { calcNetArea, calcPaint, calcWallpaper, calcTile } from './calc-paint-tile';

describe('calcPaintTile', () => {
  it('扣除面積大於總面積時防負數，並正確計損耗率', () => {
    const neg = calcNetArea({ grossAreaSqm: 10, deductAreaSqm: 25, wastePercent: 10 });
    expect(neg.netSqm).toBe(0);
    expect(neg.withWasteSqm).toBe(0);

    const ok = calcNetArea({ grossAreaSqm: 50, deductAreaSqm: 10, wastePercent: 10 });
    expect(ok.netSqm).toBe(40);
    expect(ok.withWasteSqm).toBe(44);
  });

  it('油漆雙層塗刷計算準確', () => {
    const res = calcPaint({
      grossAreaSqm: 50,
      deductAreaSqm: 0,
      wastePercent: 10,
      coats: 2,
      coverageSqmPerL: 11,
    });
    // 50 * 1.1 = 55 m², * 2 coats / 11 = 10 L
    expect(res.withWasteSqm).toBe(55);
    expect(res.litersExact).toBe(10);
    expect(res.buckets5L).toBe(2);
  });

  it('牆紙卷數計算準確（0.53m × 10m）', () => {
    const res = calcWallpaper({
      grossAreaSqm: 20,
      deductAreaSqm: 0,
      wastePercent: 10,
      rollWidthM: 0.53,
      rollLengthM: 10,
    });
    expect(res.rollAreaSqm).toBe(5.3);
    expect(res.rollsNeeded).toBe(5); // 22 / 5.3 = 4.15 -> 5 卷
  });

  it('地磚塊數與盒數計算準確（60x60cm，每盒 4 塊）', () => {
    const res = calcTile({
      grossAreaSqm: 20,
      deductAreaSqm: 0,
      wastePercent: 10,
      tileLengthCm: 60,
      tileWidthCm: 60,
      tilesPerBox: 4,
    });
    // 22 / 0.36 = 61.11 -> 62 塊 -> 16 盒
    expect(res.tilesNeeded).toBe(62);
    expect(res.boxesNeeded).toBe(16);
  });

  it('0 與負數輸入唔會出現 NaN', () => {
    const p = calcPaint({
      grossAreaSqm: 0,
      deductAreaSqm: -5,
      wastePercent: -10,
      coats: 0,
      coverageSqmPerL: 0,
    });
    expect(p.litersExact).toBe(0);
    expect(p.buckets5L).toBe(0);
    expect(Number.isNaN(p.litersExact)).toBe(false);
  });
});
