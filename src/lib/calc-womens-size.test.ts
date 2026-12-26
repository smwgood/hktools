import { describe, it, expect } from 'vitest';
import {
  lookupWomensTops,
  lookupWomensBySize,
  lookupWomensPants,
  lookupWomensShoes,
  buildWomensCopyText,
  buildWomensShareText,
} from './calc-womens-size';

describe('lookupWomensTops & mismatch handling', () => {
  it('三圍一致時回傳對應HK/UK/US/EU/JP/KR(含韓國44/55/66/77)', () => {
    const res = lookupWomensTops({ bustCm: 86, waistCm: 67, hipCm: 93 });
    expect(res.valid).toBe(true);
    expect(res.heroValue).toBe('國際 S');
    expect(res.subText).toContain('韓國55');
    expect(res.metrics.find((m) => m.label.includes('KR'))?.value).toContain('55');
  });

  it('三圍不一致時以最大圍為準並清楚講明原因', () => {
    const res = lookupWomensTops({ bustCm: 86, waistCm: 67, hipCm: 103 }); // S / S / L -> L
    expect(res.valid).toBe(true);
    expect(res.heroValue).toBe('國際 L');
    expect(res.advice).toContain('最大圍');
    expect(res.advice).toContain('臀圍');
  });

  it('已知尺碼反查：韓國66對應國際M', () => {
    const res = lookupWomensBySize('kr', 'M');
    expect(res.valid).toBe(true);
    expect(res.subText).toContain('韓國66');
  });
});

describe('lookupWomensPants & lookupWomensShoes', () => {
  it('女裝褲碼列腰圍吋數與各國褲碼，腰臀不一致取較大圍', () => {
    const res = lookupWomensPants({ waistCm: 67, hipCm: 98 }); // S / M -> M
    expect(res.valid).toBe(true);
    expect(res.heroValue).toContain('M');
    expect(res.heroValue).toContain('W28–29');
    expect(res.advice).toContain('較大圍');
  });

  it('女裝鞋碼以腳長cm基準換算並附高跟鞋提示', () => {
    const res = lookupWomensShoes(23.5);
    expect(res.valid).toBe(true);
    expect(res.metrics.find((m) => m.label === 'EU')?.value).toBe('38');
    expect(res.metrics.find((m) => m.label.includes('US'))?.value).toBe('6.5');
    expect(res.metrics.find((m) => m.label === 'UK')?.value).toBe('4.5');
    expect(res.advice).toContain('高跟鞋');
  });
});

describe('validation & copy/share format', () => {
  it('0、負數、空白及範圍外數值一律報錯，唔會靜默截斷', () => {
    expect(lookupWomensTops({ bustCm: 0, waistCm: 67, hipCm: 93 }).valid).toBe(false);
    expect(lookupWomensTops({ bustCm: 150, waistCm: 67, hipCm: 93 }).valid).toBe(false);
    expect(lookupWomensPants({ waistCm: -60, hipCm: 93 }).valid).toBe(false);
    expect(lookupWomensShoes(15).valid).toBe(false);
    expect(lookupWomensShoes(32).valid).toBe(false);
  });

  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = lookupWomensTops({ bustCm: 86, waistCm: 67, hipCm: 93 });
    const copy = buildWomensCopyText(res);
    expect(copy).toContain('國際S');
    expect(copy).toContain('KR 55');
    expect(copy).not.toContain('852kit.com');
    expect(copy).not.toContain('http');

    const share = buildWomensShareText(res);
    expect(share).toContain('https://www.852kit.com/tools/womens-size/?utm_source=share&utm_medium=referral&utm_campaign=womens-size');
    expect(share.match(/852kit\.com/g)?.length).toBe(1);
    expect(buildWomensCopyText(lookupWomensShoes(0))).toBe('');
  });
});
