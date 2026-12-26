import { describe, it, expect } from 'vitest';
import {
  RING_SIZE_TABLE,
  lookupByCircumference,
  lookupByDiameter,
  lookupBySize,
  buildRingCopyText,
  buildRingShareText,
} from './calc-ring-size';

describe('RING_SIZE_TABLE mathematical consistency', () => {
  it('每行符合歐碼=圍長(取整)及內徑≈圍長/π', () => {
    for (const row of RING_SIZE_TABLE) {
      expect(row.eu).toBe(Math.round(row.circMm));
      expect(Math.abs(row.diamMm - row.circMm / Math.PI)).toBeLessThanOrEqual(0.15);
    }
  });

  it('美碼公式 C ≈ 36.54 + 2.5535*US 與對照表一致(誤差<=0.3mm)', () => {
    for (const row of RING_SIZE_TABLE) {
      const approxCirc = 36.54 + 2.5535 * row.us;
      expect(Math.abs(row.circMm - approxCirc), `US ${row.us}`).toBeLessThanOrEqual(0.3);
    }
  });

  it('抽查關鍵尺碼：US 6 / HK 13 / EU 52 / JP 11 ≈ 51.9mm / 16.5mm', () => {
    const res = lookupBySize('us', 6);
    expect(res.valid).toBe(true);
    expect(res.match?.hk).toBe(13);
    expect(res.match?.eu).toBe(52);
    expect(res.match?.jp).toBe(11);
    expect(res.match?.circMm).toBe(51.9);
    expect(res.match?.diamMm).toBe(16.5);
  });
});

describe('lookup conversions & three-way handoff', () => {
  it('三種入法互通：圍長 → 內徑 → 圈口得到一致結果', () => {
    const byCirc = lookupByCircumference(54.4);
    expect(byCirc.valid).toBe(true);
    expect(byCirc.match?.hk).toBe(15);
    expect(byCirc.match?.us).toBe(7);

    const byDiam = lookupByDiameter(byCirc.match!.diamMm);
    expect(byDiam.valid).toBe(true);
    expect(byDiam.match?.hk).toBe(15);

    const bySize = lookupBySize('hk', byDiam.match!.hk);
    expect(bySize.valid).toBe(true);
    expect(bySize.match?.us).toBe(7);
    expect(bySize.match?.eu).toBe(54);
    expect(bySize.match?.jp).toBe(14);
  });

  it('介乎兩個size之間會提示並建議揀大半號', () => {
    const between = lookupByCircumference(52.5); // between HK 13 (51.9) and HK 14 (53.1)
    expect(between.valid).toBe(true);
    expect(between.isBetweenSizes).toBe(true);
    expect(between.lower?.hk).toBe(13);
    expect(between.upper?.hk).toBe(14);
    expect(between.match?.hk).toBe(14);
    expect(between.advice).toContain('建議揀大半號');
  });

  it('0、負數、空白及超出常見範圍一律報錯，唔會靜默截斷', () => {
    expect(lookupByCircumference(0).valid).toBe(false);
    expect(lookupByCircumference(-50).valid).toBe(false);
    expect(lookupByCircumference(Number.NaN).valid).toBe(false);
    expect(lookupByCircumference(30).valid).toBe(false);
    expect(lookupByCircumference(90).valid).toBe(false);

    expect(lookupByDiameter(0).valid).toBe(false);
    expect(lookupByDiameter(10).valid).toBe(false);
    expect(lookupByDiameter(30).valid).toBe(false);
    expect(lookupBySize('hk', 99).valid).toBe(false);
  });
});

describe('copy & share text format', () => {
  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = lookupByCircumference(51.9);
    const copy = buildRingCopyText(res);
    expect(copy).toContain('香港(HK)：13');
    expect(copy).toContain('美國(US)：6');
    expect(copy).toContain('歐洲(EU)：52');
    expect(copy).toContain('日本(JP)：11');
    expect(copy).not.toContain('852kit.com');
    expect(copy).not.toContain('http');

    const share = buildRingShareText(res);
    expect(share).toContain('戒指圈口換算');
    expect(share).toContain('https://www.852kit.com/tools/ring-size/?utm_source=share&utm_medium=referral&utm_campaign=ring-size');
    expect(share.match(/852kit\.com/g)?.length).toBe(1);
  });

  it('無效結果時複製與分享文字均為空字串', () => {
    expect(buildRingCopyText(lookupByCircumference(0))).toBe('');
    expect(buildRingShareText(lookupByCircumference(0))).toBe('');
  });
});
