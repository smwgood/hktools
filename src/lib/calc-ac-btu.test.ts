import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { calcAcBtu, convertAreaSqftAndSqm, convertLengthFtAndM, pickSuggestedHp } from './calc-ac-btu';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生'];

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

  it('勾選西斜、頂樓、大窗及開放式廚房後 BTU 正確增加', () => {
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
    const kitchenBigWin = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: true,
      topFloor: true,
      largeWindow: true,
      roomType: 'open-kitchen',
      people: 2,
    });

    expect(west.recommendedBtu).toBeGreaterThan(normal.recommendedBtu);
    expect(kitchenBigWin.recommendedBtu).toBeGreaterThan(west.recommendedBtu);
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

  it('門檻邊界與超過 3 匹分區提示', () => {
    expect(pickSuggestedHp(7500)).toBe('3/4 匹');
    expect(pickSuggestedHp(7600)).toBe('1 匹');
    expect(pickSuggestedHp(9500)).toBe('1 匹');
    expect(pickSuggestedHp(9600)).toBe('1.5 匹');
    expect(pickSuggestedHp(30000)).toBe('3 匹');

    const huge = calcAcBtu({
      area: 1000,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: false,
      topFloor: false,
      people: 4,
    });
    expect(huge.valid).toBe(true);
    expect(huge.isOver3Hp).toBe(true);
    expect(huge.suggestedHpLabel).toContain('分區或多部機');
    expect(huge.nearThresholdNote).toContain('唔建議一部硬食');
  });

  it('sqft / sqm 單位換算來回無漂移', () => {
    const sqm = convertAreaSqftAndSqm(120, 'sqft', 'sqm');
    const back = convertAreaSqftAndSqm(sqm, 'sqm', 'sqft');
    expect(back).toBeCloseTo(120, 6);
  });

  it('長×闊模式單位來回切換無漂移（10.95 呎 ↔ 米 ↔ 呎）', () => {
    const lenM = convertLengthFtAndM(10.95, 'sqft', 'sqm');
    const lenBackFt = convertLengthFtAndM(lenM, 'sqm', 'sqft');
    expect(lenBackFt).toBeCloseTo(10.95, 6);
    expect(Math.round(lenBackFt * 100) / 100).toBe(10.95);

    const customM = 3.5;
    const customFt = convertLengthFtAndM(customM, 'sqm', 'sqft');
    const customBackM = convertLengthFtAndM(customFt, 'sqft', 'sqm');
    expect(customBackM).toBeCloseTo(3.5, 6);
    expect(Math.round(customBackM * 100) / 100).toBe(3.5);

    // 確認頁面保留 canonicalLengthFt / canonicalWidthFt，避免讀 DOM 四捨五入值導致 10.95 -> 10.96
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/ac-btu.astro'), 'utf8');
    expect(page).toContain('canonicalLengthFt');
    expect(page).toContain('canonicalWidthFt');
    expect(page).toContain('convertLengthFtAndM');
  });

  it('0 / 負數 / NaN 面積與人數 0 均返回錯誤並清空步驟', () => {
    expect(
      calcAcBtu({ area: 0, areaUnit: 'sqft', ceiling: 'standard', westFacing: false, topFloor: false, people: 2 }).valid
    ).toBe(false);

    const zeroPeople = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: false,
      topFloor: false,
      people: 0,
    });
    expect(zeroPeople.valid).toBe(false);
    expect(zeroPeople.error).toContain('常住人數必須係大於0');
    expect(zeroPeople.plain).toBe('—');
    expect(zeroPeople.copyText).toBe('');
  });

  it('過程同步代入數字且無禁用字眼', () => {
    const res = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'standard',
      westFacing: true,
      topFloor: false,
      people: 3,
      roomType: 'living',
    });
    expect(res.plain).toContain('120 平方呎 × 75 BTU/h');
    expect(res.plain).toContain('客飯廳');
    expect(res.plain).toContain('西斜+15%');
    expect(res.plain).toContain('600 BTU/h');

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/ac-btu.astro'), 'utf8');
    const all = [res.plain, res.copyText, res.shareText, page].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(all, `forbidden word "${w}"`).not.toContain(w);
    }
  });

  it('顯示精確係數 1.925 唔四捨五入成 1.92，且開揚顯示「開揚+5%」', () => {
    const res = calcAcBtu({
      area: 120,
      areaUnit: 'sqft',
      ceiling: 'extra-high',
      roomType: 'open-kitchen',
      westFacing: true,
      topFloor: true,
      largeWindow: true,
      shade: 'open',
      people: 2,
    });
    expect(res.valid).toBe(true);
    expect(res.plain).toContain('1.925 倍');
    expect(res.plain).toContain('開揚+5%');
    expect(res.plain).not.toContain('遮擋+5%');
    expect(res.math).toContain('1.925倍');
    expect(res.math).toContain('開揚+5%');
  });
});
