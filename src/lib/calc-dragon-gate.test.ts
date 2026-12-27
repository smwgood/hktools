import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  calcDragonGate,
  formatPctClean,
  getDragonGateComment,
  nextSeenCount,
  splitPercentagesExact100,
} from './calc-dragon-gate';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生', '值得博', '保證贏錢', '必贏', '撞柱', '門外', '入球'];

describe('calcDragonGate', () => {
  it('formats integer percentages without decimal places and non-integers with 1 decimal', () => {
    expect(formatPctClean(48.0)).toBe('48%');
    expect(formatPctClean(0.0)).toBe('0%');
    expect(formatPctClean(12.5)).toBe('12.5%');
  });

  it('adjacent cards (7 & 8) have 0 gap ranks and 0% win probability', () => {
    const res = calcDragonGate({ cardA: 7, cardB: 8 });
    expect(res.valid).toBe(true);
    expect(res.gapRanks).toBe(0);
    expect(res.winCards).toBe(0);
    expect(res.postCards).toBe(6);
    expect(res.missCards).toBe(44);
    expect(res.remainingTotal).toBe(50);
    expect(res.winPctText).toBe('0%');
    expect(res.postPctText).toBe('12%');
    expect(res.missPctText).toBe('88%');
    expect(Number((res.winPct + res.postPct + res.missPct).toFixed(1))).toBe(100);
  });

  it('A and K give maximum 11 gap ranks (44/50 = 88% win, 6/50 = 12% post)', () => {
    const res = calcDragonGate({ cardA: 13, cardB: 1 });
    expect(res.valid).toBe(true);
    expect(res.lowLabel).toBe('A');
    expect(res.highLabel).toBe('K');
    expect(res.gapRanks).toBe(11);
    expect(res.winCards).toBe(44);
    expect(res.postCards).toBe(6);
    expect(res.missCards).toBe(0);
    expect(res.winPctText).toBe('88%');
    expect(res.postPctText).toBe('12%');
    expect(res.missPctText).toBe('0%');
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
    expect(ok.postCards).toBe(5);
    expect(ok.winCards).toBe(42);

    const tooMany = calcDragonGate({ cardA: 1, cardB: 13, seenByRank: { 1: 4 } });
    expect(tooMany.valid).toBe(false);
    expect(tooMany.error).toContain('最多剩 3 張');
  });

  it('percentages always sum to exactly 100%', () => {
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

  it('seen card tap cycles 0 → 1 → 2 → 3 → 4 → 0', () => {
    expect(nextSeenCount(0, 4)).toBe(1);
    expect(nextSeenCount(1, 4)).toBe(2);
    expect(nextSeenCount(2, 4)).toBe(3);
    expect(nextSeenCount(3, 4)).toBe(4);
    expect(nextSeenCount(4, 4)).toBe(0);
    expect(nextSeenCount(-1, 4)).toBe(0);
  });

  it('comment thresholds strictly follow winPct (only 45–55% mentions 一半半)', () => {
    expect(getDragonGateComment(0, 0)).toContain('相鄰');
    expect(getDragonGateComment(4, 0)).toContain('0%');
    expect(getDragonGateComment(2, 16)).not.toContain('一半半');
    expect(getDragonGateComment(4, 33.3)).not.toContain('一半半');
    expect(getDragonGateComment(4, 44.9)).not.toContain('一半半');
    expect(getDragonGateComment(6, 45)).toContain('一半半');
    expect(getDragonGateComment(6, 48)).toContain('一半半');
    expect(getDragonGateComment(6, 55)).toContain('一半半');
    expect(getDragonGateComment(7, 55.1)).not.toContain('一半半');
    expect(getDragonGateComment(9, 75)).toContain('相當高');
    expect(getDragonGateComment(11, 88)).toContain('非常闊');

    const fiveTen = calcDragonGate({ cardA: 5, cardB: 10 });
    expect(fiveTen.gapRanks).toBe(4);
    expect(fiveTen.copyText).toContain('門入面有4個點');
    expect(fiveTen.comment).not.toContain('一半半');
  });

  it('output includes both cards and card counts, zero old wording across page and meta', () => {
    const res = calcDragonGate({ cardA: 3, cardB: 10 });
    expect(res.copyText).toContain('3同10');
    expect(res.copyText).toContain('門入面有6個點');
    expect(res.copyText).toContain('24隻');
    expect(res.copyText).toContain('6隻');
    expect(res.copyText).toContain('20隻');
    expect(res.copyText).toContain('48%');
    expect(res.shareText).toContain('utm_source=share');
    expect(res.shareText).not.toContain('cardA');
    expect(res.shareText).not.toContain('cardB');

    const pageSrc = readFileSync(resolve(process.cwd(), 'src/pages/tools/shoot-the-dragon-gate.astro'), 'utf8');
    expect(pageSrc).toContain('第一隻牌');
    expect(pageSrc).toContain('第二隻牌');
    expect(pageSrc).toContain('已額外出過嘅牌(唔計兩隻門牌，各撳0–4隻)');
    expect(pageSrc).toContain('兩隻牌有幾闊，射入、中柱、出界機會一次過計畀你');
    const allText = [res.comment, res.keyLine, res.plain, res.math, res.copyText, res.shareText, pageSrc].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(allText, `forbidden word "${w}"`).not.toContain(w);
    }
  });
});
