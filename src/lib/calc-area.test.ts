import { describe, it, expect } from 'vitest';
import {
  convertArea,
  convertLength,
  convertFeetInches,
  calcPropertyMetrics,
  calcRectArea,
  buildAreaCopyText,
  buildAreaShareText,
  SQFT_PER_SQM,
  SQM_PER_PING,
} from './calc-area';

describe('calcArea v2', () => {
  it('1. 500 平方呎＝46.45 平方米＝14.05 坪；1000 平方呎＝92.9 平方米＝28.1 坪', () => {
    const r500 = convertArea(500, 'sqft')!;
    expect(r500.sqm).toBe(46.45);
    expect(r500.ping).toBe(14.05);

    const r1000 = convertArea(1000, 'sqft')!;
    expect(r1000.sqm).toBe(92.9);
    expect(r1000.ping).toBe(28.1);
  });

  it('2. 1 平方呎顯示約 0.0929 平方米、0.0281 坪，唔會誤差過大', () => {
    const r1 = convertArea(1, 'sqft')!;
    expect(r1.sqm).toBe(0.0929);
    expect(r1.ping).toBe(0.0281);

    const back = convertArea(r1.sqm, 'sqm')!;
    expect(Math.abs(back.sqft - 1)).toBeLessThan(0.001);
  });

  it('3. 30 坪＝99.17 平方米＝1,067.5 平方呎', () => {
    const r30 = convertArea(30, 'ping')!;
    expect(r30.sqm).toBe(99.17);
    expect(r30.sqft).toBe(1067.5);
  });

  it('4. 120cm＝47.24 吋＝3.937 呎＝1.2 米；60 吋＝152.4cm', () => {
    const r120 = convertLength(120, 'cm')!;
    expect(r120.in).toBe(47.24);
    expect(r120.ft).toBe(3.937);
    expect(r120.m).toBe(1.2);

    const r60 = convertLength(60, 'in')!;
    expect(r60.cm).toBe(152.4);
  });

  it('5. 5 呎 5 吋＝65 吋＝165.1cm；mm 換算正確；12 吋自動進位', () => {
    const fi = convertFeetInches(5, 5)!;
    expect(fi.totalInches).toBe(65);
    expect(fi.didCarry).toBe(false);
    expect(fi.lengths.cm).toBe(165.1);
    expect(fi.lengths.mm).toBe(1651);

    const carry = convertFeetInches(5, 14)!;
    expect(carry.didCarry).toBe(true);
    expect(carry.normalizedFeet).toBe(6);
    expect(carry.normalizedInches).toBe(2);
    expect(carry.totalInches).toBe(74);

    const mm = convertLength(1200, 'mm')!;
    expect(mm.cm).toBe(120);
    expect(mm.m).toBe(1.2);
  });

  it('6. 實用 400 呎、建築 500 呎，實用率 80%；售價 $6,000,000 實用呎價 $15,000、建築呎價 $12,000', () => {
    const p = calcPropertyMetrics({
      saleable: 400,
      saleableUnit: 'sqft',
      gross: 500,
      grossUnit: 'sqft',
      priceHkd: 6000000,
    });
    expect(p.efficiencyPercent).toBe(80);
    expect(p.efficiencyWarning).toBeUndefined();
    expect(p.saleablePricePerSqft).toBe(15000);
    expect(p.grossPricePerSqft).toBe(12000);
  });

  it('7. 實用大過建築時警告；只填部分資料唔報錯', () => {
    const warn = calcPropertyMetrics({
      saleable: 550,
      saleableUnit: 'sqft',
      gross: 500,
      grossUnit: 'sqft',
    });
    expect(warn.efficiencyWarning).toBeTruthy();

    const partial = calcPropertyMetrics({
      saleable: 400,
      saleableUnit: 'sqft',
      grossUnit: 'sqft',
    });
    expect(partial.hasAnyData).toBe(true);
    expect(Object.keys(partial.errors)).toHaveLength(0);
    expect(partial.efficiencyPercent).toBeUndefined();
    expect(partial.saleablePricePerSqft).toBeUndefined();
  });

  it('8. 3m×4m＝12 平方米＝129.17 平方呎＝3.63 坪；混用單位正確；扣減面積過大警告', () => {
    const r = calcRectArea({
      length1: 3,
      width1: 4,
      length1Unit: 'm',
      width1Unit: 'm',
    });
    expect(r.valid).toBe(true);
    expect(r.net!.sqm).toBe(12);
    expect(r.net!.sqft).toBe(129.17);
    expect(r.net!.ping).toBe(3.63);

    const mixed = calcRectArea({
      length1: 3,
      width1: 10,
      length1Unit: 'm',
      width1Unit: 'ft',
    });
    expect(mixed.valid).toBe(true);
    expect(mixed.net!.sqm).toBeCloseTo(9.144, 2);

    const tooBig = calcRectArea({
      length1: 3,
      width1: 4,
      length1Unit: 'm',
      width1Unit: 'm',
      deduct: 15,
      deductUnit: 'sqm',
    });
    expect(tooBig.valid).toBe(false);
    expect(tooBig.deductTooBig).toBe(true);
    expect(tooBig.warning).toBeTruthy();
  });

  it('9. 0 / 負數 / NaN 邊界處理', () => {
    const zero = convertArea(0, 'sqft')!;
    expect(zero.sqft).toBe(0);
    expect(zero.sqm).toBe(0);
    expect(convertArea(-10, 'sqft')).toBeNull();
    expect(convertArea(Number.NaN, 'sqm')).toBeNull();
    expect(convertLength(-5, 'cm')).toBeNull();
    expect(convertLength(Number.NaN, 'in')).toBeNull();

    const sqm1 = convertArea(1, 'sqm')!;
    expect(sqm1.sqft).toBe(Math.round(SQFT_PER_SQM * 100) / 100);
    expect(sqm1.ping).toBe(Math.round((1 / SQM_PER_PING) * 10000) / 10000);
  });

  it('10. 複製文字乾淨無連結；分享文字有 UTM 連結但 URL 無面積、售價、結果', () => {
    const area = convertArea(500, 'sqft');
    const length = convertLength(120, 'cm');
    const property = calcPropertyMetrics({
      saleable: 400,
      saleableUnit: 'sqft',
      gross: 500,
      grossUnit: 'sqft',
      priceHkd: 6000000,
    });
    const copyText = buildAreaCopyText({ area, length, property });
    expect(copyText).toContain('500平方呎');
    expect(copyText).toContain('80%');
    expect(copyText).toContain('$15,000');
    expect(copyText).not.toContain('http');

    const shareText = buildAreaShareText({ area, length, property });
    expect(shareText).toContain(
      'https://www.852kit.com/tools/area-converter/?utm_source=share&utm_medium=referral&utm_campaign=area-converter'
    );
    const urlMatch = shareText.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    const parsedUrl = new URL(urlMatch![0]);
    expect(parsedUrl.search).toBe(
      '?utm_source=share&utm_medium=referral&utm_campaign=area-converter'
    );
    expect(urlMatch![0]).not.toContain('500');
    expect(urlMatch![0]).not.toContain('6000000');
  });
});
