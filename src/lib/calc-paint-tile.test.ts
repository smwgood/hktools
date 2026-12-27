import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  TILE_PATTERN_WASTE,
  calcBestCanCombo,
  calcNetArea,
  calcPaint,
  calcRoomDimensions,
  calcTile,
  calcWallpaper,
  convertArea,
  convertLength,
} from './calc-paint-tile';

describe('calcPaintTile', () => {
  it('扣除面積大於總面積時明確警告(唔靜默變0)，並正確計損耗率', () => {
    const neg = calcNetArea({ grossAreaSqm: 10, deductAreaSqm: 25, wastePercent: 10 });
    expect(neg.valid).toBe(false);
    expect(neg.error).toContain('大過總面積');
    expect(neg.netSqm).toBe(0);

    const ok = calcNetArea({ grossAreaSqm: 50, deductAreaSqm: 10, wastePercent: 10 });
    expect(ok.valid).toBe(true);
    expect(ok.netSqm).toBe(40);
    expect(ok.withWasteSqm).toBe(44);
  });

  it('平方米⇄平方呎、米⇄呎來回切換唔漂移', () => {
    const sqft = convertArea(50, 'sqm', 'sqft');
    expect(convertArea(sqft, 'sqft', 'sqm')).toBeCloseTo(50, 6);
    const ft = convertLength(4.5, 'm', 'ft');
    expect(convertLength(ft, 'ft', 'm')).toBeCloseTo(4.5, 6);
  });

  it('房間尺寸模式自動計牆身、天花、地面與門窗扣除/腳線', () => {
    const room = calcRoomDimensions({
      lengthM: 4,
      widthM: 3,
      heightM: 2.5,
      doorCount: 1,
      doorAreaSqm: 1.6,
      windowCount: 1,
      windowAreaSqm: 1.4,
      doorWidthM: 0.8,
    });
    expect(room.valid).toBe(true);
    expect(room.perimeterM).toBe(14);
    expect(room.wallGrossSqm).toBe(35);
    expect(room.floorSqm).toBe(12);
    expect(room.ceilingSqm).toBe(12);
    expect(room.deductTotalSqm).toBe(3);
    expect(room.baseboardM).toBe(13.2);
  });

  it('油漆雙層塗刷及最少浪費罐裝組合計算準確', () => {
    const res = calcPaint({
      grossAreaSqm: 50,
      deductAreaSqm: 0,
      wastePercent: 10,
      coats: 2,
      coverageSqmPerL: 11,
    });
    expect(res.valid).toBe(true);
    expect(res.withWasteSqm).toBe(55);
    expect(res.litersExact).toBe(10);
    expect(res.buckets5L).toBe(2);
    expect(res.canCombo.totalLiters).toBe(10);
    expect(res.canCombo.leftoverLiters).toBe(0);

    const combo = calcBestCanCombo(8.2);
    expect(combo.totalLiters).toBe(8.5); // 1x5L + 1x2.5L + 1x1L
    expect(combo.leftoverLiters).toBe(0.3);
  });

  it('牆紙幅數計法(含花距對花)及面積法對照', () => {
    const noMatch = calcWallpaper({
      grossAreaSqm: 20,
      deductAreaSqm: 0,
      wastePercent: 10,
      rollWidthM: 0.53,
      rollLengthM: 10,
      wallHeightM: 2.6,
      repeatCm: 0,
      matchPattern: false,
    });
    expect(noMatch.rollAreaSqm).toBe(5.3);
    expect(noMatch.areaMethodRolls).toBe(5);
    expect(noMatch.stripsPerRoll).toBe(3); // floor(10 / 2.6) = 3

    const matched = calcWallpaper({
      grossAreaSqm: 20,
      deductAreaSqm: 0,
      wastePercent: 10,
      rollWidthM: 0.53,
      rollLengthM: 10,
      wallHeightM: 2.6,
      repeatCm: 64,
      matchPattern: true,
    });
    expect(matched.stripHeightM).toBe(3.24);
    expect(matched.rollsNeeded).toBeGreaterThanOrEqual(noMatch.rollsNeeded);
  });

  it('地磚塊數、盒數與鋪法損耗建議', () => {
    expect(TILE_PATTERN_WASTE.straight.waste).toBe(10);
    expect(TILE_PATTERN_WASTE.diagonal.waste).toBe(15);
    expect(TILE_PATTERN_WASTE.herringbone.waste).toBe(18);

    const res = calcTile({
      grossAreaSqm: 20,
      deductAreaSqm: 0,
      wastePercent: 10,
      tileLengthCm: 60,
      tileWidthCm: 60,
      tilesPerBox: 4,
    });
    expect(res.tilesNeeded).toBe(62);
    expect(res.boxesNeeded).toBe(16);
  });

  it('0 與負數輸入返回 valid:false 並檢查相關工具連結', () => {
    const p = calcPaint({
      grossAreaSqm: 0,
      deductAreaSqm: -5,
      wastePercent: -10,
      coats: 0,
      coverageSqmPerL: 0,
    });
    expect(p.valid).toBe(false);
    expect(p.litersExact).toBe(0);
    expect(p.buckets5L).toBe(0);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/paint-tile.astro'), 'utf8');
    expect(page).toContain('area-converter');
    expect(page).toContain('furniture-lift-check');
    expect(page).toContain('moving-box-calc');
    expect(page).toContain('ac-btu');
    expect(page).toContain('data-stepper="1"');
  });
});
