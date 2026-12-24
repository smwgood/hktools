import { describe, expect, it } from 'vitest';
import { buildDepartureText, calcDepartureTimeline } from './calc-departure-timeline';

describe('calcDepartureTimeline', () => {
  it('handles empty steps safely', () => {
    const res = calcDepartureTimeline('08:30', []);
    expect(res.valid).toBe(false);
    expect(res.steps).toEqual([]);
  });

  it('sorts steps chronologically including 0-minute step', () => {
    const res = calcDepartureTimeline('08:30', [
      { id: '1', title: '出發', minutesBefore: 0 },
      { id: '2', title: '換衫', minutesBefore: 20 },
      { id: '3', title: '食早餐', minutesBefore: 45 },
    ]);
    expect(res.valid).toBe(true);
    expect(res.earliestTime).toBe('07:45');
    expect(res.totalLeadMinutes).toBe(45);
    expect(res.steps.map((s) => s.timeStr)).toEqual(['07:45', '08:10', '08:30']);

    const text = buildDepartureText('返工', res);
    expect(text).toContain('07:45｜食早餐(出門前45分鐘)');
    expect(text).toContain('08:30｜最遲出門/出發');
  });

  it('wraps accurately across midnight to previous day', () => {
    const res = calcDepartureTimeline('00:30', [
      { id: '1', title: '去機場', minutesBefore: 90 },
      { id: '2', title: '鎖門', minutesBefore: 10 },
    ]);
    expect(res.earliestTime).toBe('23:00');
    expect(res.earliestPrevDay).toBe(true);
    expect(res.steps[0].prevDay).toBe(true);
    expect(res.steps[0].timeStr).toBe('23:00');
    expect(res.steps[1].prevDay).toBe(false);
    expect(res.steps[1].timeStr).toBe('00:20');
  });
});
