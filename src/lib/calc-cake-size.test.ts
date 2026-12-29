import { describe, it, expect } from 'vitest';
import {
  calcCakeByPeople,
  calcCakeByPounds,
  roundUpToStandardCakeLb,
  splitIntoCakes,
  buildCakeCopyText,
  buildCakeShareText,
} from './calc-cake-size';

describe('roundUpToStandardCakeLb & splitIntoCakes', () => {
  it('向上取常見餅店規格，唔出買唔到嘅小數磅', () => {
    expect(roundUpToStandardCakeLb(0.8)).toBe(1);
    expect(roundUpToStandardCakeLb(1.0)).toBe(1);
    expect(roundUpToStandardCakeLb(1.1)).toBe(1.5);
    expect(roundUpToStandardCakeLb(2.37)).toBe(2.5);
    expect(roundUpToStandardCakeLb(3.2)).toBe(4);
    expect(roundUpToStandardCakeLb(5.0)).toBe(5);
    expect(roundUpToStandardCakeLb(5.5)).toBeNull();
  });

  it('人數太多超過5磅時建議分兩個蛋糕', () => {
    const cakes = splitIntoCakes(6.2);
    expect(cakes.length).toBe(2);
    expect(cakes.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(6.2);
    expect(cakes).toEqual([4, 2.5]);
  });
});

describe('calcCakeByPeople & calcCakeByPounds', () => {
  it('幾多人食：2磅約夠8–12人飯後甜品，小童預設按半份計', () => {
    const res = calcCakeByPeople({
      adults: 10,
      children: 0,
      occasion: 'dessert',
    });
    expect(res.valid).toBe(true);
    expect(res.totalLbs).toBe(2);
    expect(res.roundInchText).toBe('約8吋');
    expect(res.servingMin).toBeLessThanOrEqual(10);
    expect(res.servingMax).toBeGreaterThanOrEqual(10);
    expect(res.isMultiCake).toBe(false);

    const withKids = calcCakeByPeople({
      adults: 6,
      children: 4,
      occasion: 'dessert',
    });
    expect(withKids.effectivePeople).toBe(8);
  });

  it('不同場景影響每人份量：下午茶主角建議磅數 >= 飯後甜品', () => {
    const dessert = calcCakeByPeople({ adults: 10, children: 0, occasion: 'dessert' });
    const main = calcCakeByPeople({ adults: 10, children: 0, occasion: 'main' });
    expect(main.gramsPerAdult).toBeGreaterThan(dessert.gramsPerAdult);
    expect(main.totalLbs).toBeGreaterThanOrEqual(dessert.totalLbs);
  });

  it('兩個模式互通：由幾多人食推出磅數再入幾磅蛋糕，涵蓋原有人數', () => {
    const p = calcCakeByPeople({ adults: 10, children: 0, occasion: 'dessert' });
    const b = calcCakeByPounds({ pounds: p.totalLbs, occasion: 'dessert' });
    expect(b.valid).toBe(true);
    expect(b.totalLbs).toBe(2);
    expect(b.servingMin).toBe(8);
    expect(b.servingMax).toBe(12);
    expect(b.servingMin).toBeLessThanOrEqual(10);
    expect(b.servingMax).toBeGreaterThanOrEqual(10);
  });

  it('自填每磅價錢計總價，無效負數報錯', () => {
    const priced = calcCakeByPeople({
      adults: 10,
      children: 0,
      occasion: 'dessert',
      pricePerLb: 300,
    });
    expect(priced.totalPrice).toBe(600);
    expect(priced.priceError).toBeUndefined();

    const badPrice = calcCakeByPeople({
      adults: 10,
      children: 0,
      occasion: 'dessert',
      pricePerLb: -50,
    });
    expect(badPrice.totalPrice).toBeNull();
    expect(badPrice.priceError).toBeTruthy();
  });

  it('人數太多(>5磅)回傳isMultiCake=true及2個蛋糕分配', () => {
    const big = calcCakeByPeople({ adults: 30, children: 0, occasion: 'dessert' });
    expect(big.valid).toBe(true);
    expect(big.isMultiCake).toBe(true);
    expect(big.recommendedCakes.length).toBeGreaterThanOrEqual(2);
  });

  it('錯誤處理：0、負數、空白回傳valid=false及錯誤訊息', () => {
    expect(calcCakeByPeople({ adults: 0, children: 0, occasion: 'dessert' }).valid).toBe(false);
    expect(calcCakeByPeople({ adults: -2, children: 0, occasion: 'dessert' }).valid).toBe(false);
    expect(calcCakeByPeople({ adults: Number.NaN, children: 0, occasion: 'dessert' }).valid).toBe(false);
    expect(calcCakeByPounds({ pounds: 0, occasion: 'dessert' }).valid).toBe(false);
    expect(calcCakeByPounds({ pounds: -1, occasion: 'dessert' }).valid).toBe(false);
  });
});

describe('copy & share text format', () => {
  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = calcCakeByPeople({ adults: 10, children: 0, occasion: 'dessert', pricePerLb: 280 });
    const copy = buildCakeCopyText(res);
    expect(copy).toContain('10位成人');
    expect(copy).toContain('2磅');
    expect(copy).toContain('約8吋');
    expect(copy).toContain('$560');
    expect(copy).not.toContain('852kit.com');
    expect(copy).not.toContain('http');

    const share = buildCakeShareText(res);
    expect(share).toContain('蛋糕磅數人數換算');
    expect(share).toContain('https://www.852kit.com/tools/cake-size/?utm_source=share&utm_medium=referral&utm_campaign=cake-size');
    expect(share.match(/852kit\.com/g)?.length).toBe(1);
  });

  it('無效結果時複製與分享文字為空字串', () => {
    const bad = calcCakeByPounds({ pounds: 0, occasion: 'dessert' });
    expect(buildCakeCopyText(bad)).toBe('');
    expect(buildCakeShareText(bad)).toBe('');
  });

  it('cake-size page includes valid Klook affiliate link, aid=150974, tag=cake-size, rel attributes, and disclosures', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const src = readFileSync(resolve(process.cwd(), 'src/pages/tools/cake-size.astro'), 'utf8');
    const expectedUrl = 'https://www.klook.com/zh-HK/fnb/city-theme/2-81-hong-kong/?aid=150974&tag=cake-size';
    expect(src).toContain(expectedUrl);
    expect(src).toContain('aid=150974');
    expect(src).toContain('tag=cake-size');
    expect(src).toContain('rel="sponsored nofollow noopener noreferrer"');
    expect(src).toContain('target="_blank"');
    expect(src).toContain('要買蛋糕嗎？歡迎前往合作夥伴');
    expect(src).toContain('Klook選購');
    expect(src).not.toContain('(含合作夥伴連結)');
    expect(src).toContain('合作推廣聲明：');
  });
});
