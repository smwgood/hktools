import { describe, it, expect } from 'vitest';
import { calcCourtSplit, buildCourtSplitSummary } from './calc-court-split';

describe('calcCourtSplit', () => {
  it('正常計算場租＋波錢＋雜費', () => {
    const res = calcCourtSplit({
      courtFee: 236,
      ballFee: 140,
      extraFee: 24,
      players: 8,
      rounding: 'none',
    });

    expect(res.total).toBe(400);
    expect(res.perPlayer).toBe(50);
    expect(res.diff).toBe(0);
  });

  it('除唔盡時支援進位至 $1 及 $5', () => {
    const ceil1 = calcCourtSplit({
      courtFee: 118,
      ballFee: 90,
      extraFee: 0,
      players: 6,
      rounding: 'ceil-1',
    });
    expect(ceil1.total).toBe(208);
    expect(ceil1.perPlayer).toBe(35);
    expect(ceil1.diff).toBe(2);

    const ceil5 = calcCourtSplit({
      courtFee: 236,
      ballFee: 80,
      extraFee: 0,
      players: 6,
      rounding: 'ceil-5',
    });
    expect(ceil5.total).toBe(316);
    expect(ceil5.perPlayer).toBe(55);
    expect(ceil5.collectedTotal).toBe(330);
    expect(ceil5.diff).toBe(14);
  });

  it('0、負數、空值邊界處理', () => {
    const res = calcCourtSplit({
      courtFee: -100,
      ballFee: Number.NaN,
      extraFee: 0,
      players: 0,
      rounding: 'ceil-1',
    });

    expect(res.players).toBe(1);
    expect(res.total).toBe(0);
    expect(res.perPlayer).toBe(0);
  });

  it('產生打波夾錢明細文字', () => {
    const res = calcCourtSplit({
      courtFee: 236,
      ballFee: 100,
      extraFee: 0,
      players: 6,
      rounding: 'ceil-1',
    });
    const text = buildCourtSplitSummary(res, 'ceil-1');
    expect(text).toContain('打波夾錢明細');
    expect(text).toContain('場租：$236');
    expect(text).toContain('波錢／裝備：$100');
    expect(text).toContain('$56');
  });
});
