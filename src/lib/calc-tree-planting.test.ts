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

describe('calcDaysInterval (3 sub-modes + UK dates)', () => {
  it('days-nights: hotel check-in 1/12 to check-out 3/12 = 3 days / 2 nights in UK date format', () => {
    const res = calcDaysInterval({
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      subMode: 'days-nights',
      rule: 'both',
    });
    expect(res.valid).toBe(true);
    expect(res.intervals).toBe(2);
    expect(res.endpoints).toBe(3);
    expect(res.heroValue).toBe('3日・2晚');
    expect(res.subline).toContain('1/12/2026至3/12/2026');
    expect(res.diagram?.dots).toEqual(['1/12', '2/12', '3/12']);
    expect(res.plain).toContain('日子係端點，晚數係間隔');
  });

  it('days-only: leave Mon-Fri shows 5日 only and ZERO 晚 anywhere in output/diagram', () => {
    const res = calcDaysInterval({
      startDate: '2026-12-07',
      endDate: '2026-12-11',
      subMode: 'days-only',
    });
    expect(res.valid).toBe(true);
    expect(res.heroValue).toBe('5日');
    expect(res.diagram?.intervalName).toBe('間隔');
    const allOut = [
      res.heroValue,
      res.heroLabel,
      res.subline,
      res.keyLine,
      res.plain,
      res.math,
      res.copyText,
      res.shareText.replace('數日子唔好數錯：幾多日、幾多晚？', ''),
      res.diagram?.intervalName ?? '',
      res.diagram?.unitLabel ?? '',
    ].join('\n');
    expect(allOut).not.toContain('晚');
  });

  it('between-only: 1/12 to 3/12 has 1 day between (2/12); adjacent dates have 0 days', () => {
    const mid = calcDaysInterval({
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      subMode: 'between-only',
    });
    expect(mid.valid).toBe(true);
    expect(mid.heroValue).toBe('1日');
    expect(mid.subline).toContain('2/12');
    expect(mid.diagram?.dots).toEqual(['2/12']);

    const adj = calcDaysInterval({
      startDate: '2026-12-01',
      endDate: '2026-12-02',
      subMode: 'between-only',
    });
    expect(adj.valid).toBe(true);
    expect(adj.heroValue).toBe('0日');
    expect(adj.subline).toContain('0日');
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
  it('calculates clothes line pieces and clips with both points vs loop', () => {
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

  it('calculates cutting straight (3 cuts for 4 segs) vs loop (4 cuts for 4 segs) with accurate diagram cutCount', () => {
    const straight = calcLengthInterval({ mode: 'cut', total: 4, step: 1, unit: 'm', rule: 'both' });
    expect(straight.intervals).toBe(4);
    expect(straight.cuts).toBe(3);
    expect(straight.diagram?.isCut).toBe(true);
    expect(straight.diagram?.cutCount).toBe(3);
    expect(straight.heroValue).toContain('剪3刀・出4段');

    const loop = calcLengthInterval({ mode: 'cut', total: 4, step: 1, unit: 'm', rule: 'loop' });
    expect(loop.cuts).toBe(4);
    expect(loop.diagram?.cutCount).toBe(4);
    expect(loop.heroValue).toContain('剪4刀・出4段');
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
