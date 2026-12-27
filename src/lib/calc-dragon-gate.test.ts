import { describe, it, expect } from 'vitest';
import { calcDragonGate, splitPercentagesExact100 } from './calc-dragon-gate';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生', '值得博', '保證贏錢', '必贏'];

describe('calcDragonGate', () => {
  it('adjacent cards (7 & 8) have 0 gap ranks and 0.0% win probability', () => {
    const res = calcDragonGate({ cardA: 7, cardB: 8 });
    expect(res.valid).toBe(true);
    expect(res.gapRanks).toBe(0);
    expect(res.winCards).toBe(0);
    expect(res.postCards).toBe(6);
    expect(res.missCards).toBe(44);
    expect(res.remainingTotal).toBe(50);
    expect(res.winPctText).toBe('0.0%');
    expect(res.postPctText).toBe('12.0%');
    expect(res.missPctText).toBe('88.0%');
    expect(Number((res.winPct + res.postPct + res.missPct).toFixed(1))).toBe(100);
  });

  it('A and K give maximum 11 gap ranks (44/50 = 88.0% win, 6/50 = 12.0% post)', () => {
    const res = calcDragonGate({ cardA: 13, cardB: 1 });
    expect(res.valid).toBe(true);
    expect(res.lowLabel).toBe('A');
    expect(res.highLabel).toBe('K');
    expect(res.gapRanks).toBe(11);
    expect(res.winCards).toBe(44);
    expect(res.postCards).toBe(6);
    expect(res.missCards).toBe(0);
    expect(res.winPctText).toBe('88.0%');
    expect(res.postPctText).toBe('12.0%');
    expect(res.missPctText).toBe('0.0%');
  });

  it('same goalpost cards return error and clear steps/copy/share', () => {
    const res = calcDragonGate({ cardA: 5, cardB: 5 });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('門柱一樣，無得射');
    expect(res.plain).toBe('—');
    expect(res.math).toBe('—');
    expect(res.copyText).toBe('');
    expect(res.shareText).toBe('');
  });

  it('deducts extra seen cards accurately and rejects exceeding 4 cards per rank', () => {
    const ok = calcDragonGate({ cardA: 1, cardB: 13, seenByRank: { 1: 1, 7: 2 } });
    expect(ok.valid).toBe(true);
    expect(ok.remainingTotal).toBe(47);
    expect(ok.postCards).toBe(5); // A剩2 + K剩3
    expect(ok.winCards).toBe(42); // 44 - 2

    const tooMany = calcDragonGate({ cardA: 1, cardB: 13, seenByRank: { 1: 4 } });
    expect(tooMany.valid).toBe(false);
    expect(tooMany.error).toContain('最多剩 3 張');
  });

  it('percentages always sum to exactly 100.0%', () => {
    for (let a = 1; a <= 13; a++) {
      for (let b = a + 1; b <= 13; b++) {
        const res = calcDragonGate({ cardA: a, cardB: b });
        const sum = Number((res.winPct + res.postPct + res.missPct).toFixed(1));
        expect(sum, `${a}-${b} sum`).toBe(100);
      }
    }
    const [p1, p2, p3] = splitPercentagesExact100(1, 1, 1);
    expect(Number((p1 + p2 + p3).toFixed(1))).toBe(100);
  });

  it('contains zero forbidden words and keeps UTM share URL free of input params', () => {
    const res = calcDragonGate({ cardA: 3, cardB: 11 });
    expect(res.shareText).toContain('utm_source=share');
    expect(res.shareText).not.toContain('cardA');
    expect(res.shareText).not.toContain('cardB');
    const allText = [res.comment, res.keyLine, res.plain, res.math, res.copyText, res.shareText].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(allText).not.toContain(w);
    }
  });
});
