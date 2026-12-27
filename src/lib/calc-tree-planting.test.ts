import { describe, it, expect } from 'vitest';
import {
  calcDaysInterval,
  calcLengthInterval,
  convertLengthUnit,
  countEndpointsFromIntervals,
  diffLocalCalendarDays,
  isLeapYear,
} from './calc-tree-planting';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生'];

describe('countEndpointsFromIntervals', () => {
  it('handles all 4 endpoint rules accurately', () => {
    expect(countEndpointsFromIntervals(4, 'both')).toBe(5);
    expect(countEndpointsFromIntervals(4, 'one')).toBe(4);
    expect(countEndpointsFromIntervals(4, 'none')).toBe(3);
    expect(countEndpointsFromIntervals(4, 'loop')).toBe(4);
    expect(countEndpointsFromIntervals(0, 'none')).toBe(0);
    expect(countEndpointsFromIntervals(0, 'both')).toBe(1);
  });
});

describe('calcDaysInterval (數日子)', () => {
  it('calculates hotel check-in 1st to check-out 3rd as 3 days / 2 nights (inclusive)', () => {
    const res = calcDaysInterval({
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      rule: 'both',
    });
    expect(res.valid).toBe(true);
    expect(res.intervals).toBe(2);
    expect(res.endpoints).toBe(3);
    expect(res.heroValue).toBe('3日・2晚');
    expect(res.plain).toContain('日子係端點，晚數係間隔');
  });

  it('calculates leave Mon-Fri as 5 days inclusive / 3 days exclusive', () => {
    const incl = calcDaysInterval({
      startDate: '2026-12-07',
      endDate: '2026-12-11',
      rule: 'both',
    });
    expect(incl.endpoints).toBe(5);
    expect(incl.intervals).toBe(4);

    const excl = calcDaysInterval({
      startDate: '2026-12-07',
      endDate: '2026-12-11',
      rule: 'none',
    });
    expect(excl.endpoints).toBe(3);
    expect(excl.intervals).toBe(4);
  });

  it('handles leap year 2024 vs non-leap year 2025 accurately without UTC shift', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(diffLocalCalendarDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffLocalCalendarDays('2025-02-28', '2025-03-01')).toBe(1);
  });

  it('rejects endDate earlier than startDate and clears steps', () => {
    const res = calcDaysInterval({
      startDate: '2026-12-10',
      endDate: '2026-12-05',
      rule: 'both',
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain('結束日期唔可以早過開始日期');
    expect(res.plain).toBe('—');
    expect(res.math).toBe('—');
    expect(res.copyText).toBe('');
  });
});

describe('calcLengthInterval (晾衫/排隊/切嘢剪段/圍欄)', () => {
  it('calculates clothes line pieces and clips with both endpoints vs loop', () => {
    const both = calcLengthInterval({ mode: 'clothes', total: 4, step: 1, unit: 'm', rule: 'both' });
    expect(both.valid).toBe(true);
    expect(both.intervals).toBe(4);
    expect(both.endpoints).toBe(5);
    expect(both.heroValue).toBe('4件・5個夾');

    const loop = calcLengthInterval({ mode: 'clothes', total: 4, step: 1, unit: 'm', rule: 'loop' });
    expect(loop.endpoints).toBe(4);
    expect(loop.heroValue).toBe('4件・4個夾');
  });

  it('detects non-exact remainder and mentions narrower tail segment', () => {
    const res = calcLengthInterval({ mode: 'fence', total: 10, step: 3, unit: 'm', rule: 'both' });
    expect(res.valid).toBe(true);
    expect(res.intervals).toBe(3);
    expect(res.endpoints).toBe(4);
    expect(res.remainder).toBe(1);
    expect(res.subline).toContain('尾段剩1m');
  });

  it('calculates cutting straight vs closed loop accurately', () => {
    const straight = calcLengthInterval({ mode: 'cut', total: 12, step: 4, unit: 'cm', rule: 'both' });
    expect(straight.intervals).toBe(3);
    expect(straight.heroValue).toContain('剪2刀');

    const loop = calcLengthInterval({ mode: 'cut', total: 12, step: 4, unit: 'cm', rule: 'loop' });
    expect(loop.heroValue).toContain('剪3刀');
  });

  it('converts units drift-free between m, cm, ft', () => {
    const cm = convertLengthUnit(3.048, 'm', 'cm');
    const ft = convertLengthUnit(cm, 'cm', 'ft');
    const backM = convertLengthUnit(ft, 'ft', 'm');
    expect(ft).toBeCloseTo(10, 6);
    expect(backM).toBeCloseTo(3.048, 6);
  });

  it('rejects invalid / zero / step > total inputs and contains zero forbidden words', () => {
    const bad = calcLengthInterval({ mode: 'queue', total: 2, step: 5, unit: 'm', rule: 'both' });
    expect(bad.valid).toBe(false);
    expect(bad.plain).toBe('—');
    expect(bad.math).toBe('—');

    const sample = calcDaysInterval({ startDate: '2026-12-01', endDate: '2026-12-03', rule: 'both' });
    const allText = [sample.keyLine, sample.plain, sample.math, sample.copyText, sample.shareText].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(allText).not.toContain(w);
    }
  });
});
