import { describe, it, expect } from 'vitest';
import {
  lookupDailyTops,
  lookupDailyPants,
  lookupDailyShirt,
  lookupDailyShoes,
  lookupFootballJersey,
  lookupBasketballJersey,
  buildMensCopyText,
  buildMensShareText,
} from './calc-mens-size';

describe('daily mens sizes', () => {
  it('男裝日常上身：胸圍98cm對應國際M / HK M(38) / EU 48 / KR 100', () => {
    const res = lookupDailyTops(98, 'cm');
    expect(res.valid).toBe(true);
    expect(res.heroValue).toBe('國際 M');
    expect(res.subText).toContain('EU 48'.replace('EU 48', '香港M(38)'));
    expect(res.metrics.find((m) => m.label.includes('EU'))?.value).toBe('48');
    expect(res.metrics.find((m) => m.label.includes('KR'))?.value).toBe('100');
  });

  it('男裝褲碼：腰圍82cm對應W32 / EU 48', () => {
    const res = lookupDailyPants(82, 'cm');
    expect(res.valid).toBe(true);
    expect(res.heroValue).toContain('W32');
    expect(res.subText).toContain('EU 48');
  });

  it('男裝恤衫：領圍39cm對應EU 39 / 15.5"', () => {
    const res = lookupDailyShirt(39, 'cm');
    expect(res.valid).toBe(true);
    expect(res.heroValue).toContain('EU 39');
    expect(res.heroValue).toContain('15.5"');
  });

  it('男裝鞋碼以腳長cm為基準：26.5cm → UK 8 / US 8.5 / EU 42.5 / JP 26.5cm / KR 265mm', () => {
    const res = lookupDailyShoes(26.5);
    expect(res.valid).toBe(true);
    expect(res.metrics.find((m) => m.label === 'UK')?.value).toBe('8');
    expect(res.metrics.find((m) => m.label.includes('US'))?.value).toBe('8.5');
    expect(res.metrics.find((m) => m.label === 'EU')?.value).toBe('42.5');
    expect(res.metrics.find((m) => m.label.includes('KR'))?.value).toContain('265mm');
  });
});

describe('football & basketball jerseys', () => {
  it('足球波衫：落場版建議大一碼，亞洲碼提示細1–2個碼', () => {
    const fan = lookupFootballJersey({ chestCm: 98, version: 'fan' });
    const player = lookupFootballJersey({ chestCm: 98, version: 'player' });

    expect(fan.valid).toBe(true);
    expect(fan.heroValue).toBe('國際 M');
    expect(fan.subText).toContain('L–XL');

    expect(player.valid).toBe(true);
    expect(player.heroValue).toBe('國際 L');
    expect(player.advice).toContain('大一碼');
  });

  it('籃球波衫：球員版加寬鬆偏好順延尺碼，身高提示衫長', () => {
    const res = lookupBasketballJersey({
      chestCm: 98,
      version: 'player',
      fit: 'loose',
      heightCm: 165,
    });
    expect(res.valid).toBe(true);
    expect(res.heroValue).toBe('國際 XL');
    expect(res.advice).toContain('偏長');
  });
});

describe('validation & copy/share format', () => {
  it('0、負數、空白及範圍外數值一律報錯，唔會靜默截斷', () => {
    expect(lookupDailyTops(0, 'cm').valid).toBe(false);
    expect(lookupDailyTops(-50, 'cm').valid).toBe(false);
    expect(lookupDailyTops(Number.NaN, 'cm').valid).toBe(false);
    expect(lookupDailyTops(150, 'cm').valid).toBe(false);
    expect(lookupDailyShoes(18).valid).toBe(false);
    expect(lookupDailyShoes(35).valid).toBe(false);
    expect(lookupFootballJersey({ chestCm: 50, version: 'fan' }).valid).toBe(false);
  });

  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = lookupFootballJersey({ chestCm: 98, version: 'player' });
    const copy = buildMensCopyText(res);
    expect(copy).toContain('足球波衫');
    expect(copy).toContain('國際碼建議：L');
    expect(copy).not.toContain('852kit.com');
    expect(copy).not.toContain('http');

    const share = buildMensShareText(res);
    expect(share).toContain('https://www.852kit.com/tools/mens-size/?utm_source=share&utm_medium=referral&utm_campaign=mens-size');
    expect(share.match(/852kit\.com/g)?.length).toBe(1);
    expect(buildMensCopyText(lookupDailyTops(0, 'cm'))).toBe('');
  });
});
