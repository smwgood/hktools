import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  convertWeight,
  convertCattyTael,
  convertUnitPrice,
  translatePriceBetweenUnits,
  buildWeightCopyText,
  buildWeightShareText,
  G_PER_CATTY,
  G_PER_TAEL,
} from './calc-weight';

describe('calcWeight v2', () => {
  it('1. 1 斤 = 16 兩 = 604.78982 克；半斤 = 8 兩 = 302.39 克', () => {
    const one = convertWeight(1, 'catty')!;
    expect(one.catty).toBe(1);
    expect(one.tael).toBe(16);
    expect(one.g).toBe(Math.round(G_PER_CATTY * 100) / 100);
    expect(one.lb).toBe(1.333);

    const half = convertWeight(0.5, 'catty')!;
    expect(half.tael).toBe(8);
    expect(half.g).toBe(302.39);
  });

  it('2. 1 斤 8 兩複合輸入＝1.5 斤＝24 兩＝907.18 克；16 兩自動進位', () => {
    const r = convertCattyTael(1, 8)!;
    expect(r.didCarry).toBe(false);
    expect(r.weights.catty).toBe(1.5);
    expect(r.weights.tael).toBe(24);
    expect(r.weights.g).toBe(907.18);

    const carry = convertCattyTael(1, 18)!;
    expect(carry.didCarry).toBe(true);
    expect(carry.normalizedCatty).toBe(2);
    expect(carry.normalizedTael).toBe(2);
    expect(carry.weights.tael).toBe(34);
  });

  it('3. 12 兩 = 1 磅；1 兩 = 37.8 克；1 千克換算斤與磅', () => {
    const tael12 = convertWeight(12, 'tael')!;
    expect(tael12.lb).toBe(1);
    expect(tael12.g).toBe(453.59);

    const tael1 = convertWeight(1, 'tael')!;
    expect(tael1.g).toBe(37.8);
    expect(G_PER_TAEL).toBeCloseTo(37.79936375, 6);

    const kg1 = convertWeight(1, 'kg')!;
    expect(kg1.g).toBe(1000);
    expect(kg1.catty).toBe(1.653);
    expect(kg1.lb).toBe(2.205);
  });

  it('4. 市斤 (500g)、台斤 (600g)、錢 (3.78g)、分 (0.378g)', () => {
    const sj = convertWeight(1, 'shijin')!;
    expect(sj.g).toBe(500);
    expect(sj.catty).toBeCloseTo(500 / G_PER_CATTY, 3);

    const tj = convertWeight(1, 'taijin')!;
    expect(tj.g).toBe(600);
    expect(tj.catty).toBeCloseTo(600 / G_PER_CATTY, 3);

    const mace = convertWeight(1, 'mace')!;
    expect(mace.g).toBe(3.78);
    expect(mace.tael).toBe(0.1);

    const cand = convertWeight(1, 'candareen')!;
    expect(cand.g).toBe(0.378);
    expect(cand.kg).toBe(0.000378);
  });

  it('5. 單價換算與切換單位自動換算：每斤 $128 切去每 100 克變約 $21.16', () => {
    const res = convertUnitPrice(60, 'per-catty')!;
    expect(res.perCatty).toBe(60);
    expect(res.perTael).toBe(3.75);
    expect(res.perLb).toBe(45);
    expect(res.per100g).toBe(9.92);
    expect(res.perKg).toBe(99.21);

    const converted = translatePriceBetweenUnits(128, 'per-catty', 'per-100g');
    expect(converted).toBe(21.16);
  });

  it('6. 0 / 負數 / NaN 邊界處理', () => {
    const z = convertWeight(0, 'catty')!;
    expect(z.g).toBe(0);
    expect(z.kg).toBe(0);
    expect(z.catty).toBe(0);
    expect(convertWeight(-1, 'lb')).toBeNull();
    expect(convertWeight(Number.NaN, 'g')).toBeNull();
    expect(convertUnitPrice(-10, 'per-catty')).toBeNull();
    expect(convertUnitPrice(Number.NaN, 'per-lb')).toBeNull();
  });

  it('7. 複製文字乾淨無連結；分享文字含 UTM 連結且 URL 無重量/價格', () => {
    const w = convertWeight(1, 'catty');
    const p = convertUnitPrice(128, 'per-catty');
    const copy = buildWeightCopyText({ weights: w, primaryUnit: 'catty', prices: p, buyGrams: 500 });
    expect(copy).toContain('1斤');
    expect(copy).toContain('每斤$128');
    expect(copy).not.toContain('http');
    expect(copy).not.toContain('司馬');
    expect(copy).not.toContain('公斤');

    const share = buildWeightShareText({ weights: w, primaryUnit: 'catty' });
    expect(share).toContain(
      'https://www.852kit.com/tools/weight-converter/?utm_source=share&utm_medium=referral&utm_campaign=weight-converter'
    );
    const urlMatch = share.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    expect(new URL(urlMatch![0]).search).toBe(
      '?utm_source=share&utm_medium=referral&utm_campaign=weight-converter'
    );
  });

  it('8. weight-converter 頁面零舊術語(司馬斤/司馬兩/公斤)殘留', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/weight-converter.astro'), 'utf8');
    expect(page).not.toContain('司馬斤');
    expect(page).not.toContain('司馬兩');
    expect(page).not.toContain('公斤');
  });
});
