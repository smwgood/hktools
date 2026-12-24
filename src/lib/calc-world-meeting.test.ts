import { describe, expect, it } from 'vitest';
import { calcWorldMeetingRows, buildMeetingInviteText } from './calc-world-meeting';

describe('calcWorldMeetingRows', () => {
  it('handles winter DST (HKT 16:00 -> London GMT 08:00, NYC EST 03:00)', () => {
    const rows = calcWorldMeetingRows('2026-12-25', '16:00', 'hk', ['hk', 'tokyo', 'london', 'nyc']);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));
    expect(byId.hk.timeStr).toBe('16:00');
    expect(byId.hk.isWorkingHours).toBe(true);
    expect(byId.tokyo.timeStr).toBe('17:00');
    expect(byId.tokyo.tzOffsetLabel).toBe('UTC+9');
    expect(byId.london.timeStr).toBe('08:00');
    expect(byId.london.tzOffsetLabel).toBe('UTC+0');
    expect(byId.london.isWorkingHours).toBe(false);
    expect(byId.nyc.timeStr).toBe('03:00');
    expect(byId.nyc.tzOffsetLabel).toBe('UTC-5');
  });

  it('handles summer DST (HKT 16:00 -> London BST 09:00, NYC EDT 04:00)', () => {
    const rows = calcWorldMeetingRows('2026-07-15', '16:00', 'hk', ['london', 'nyc', 'sf']);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));
    expect(byId.london.timeStr).toBe('09:00');
    expect(byId.london.tzOffsetLabel).toBe('UTC+1');
    expect(byId.london.isWorkingHours).toBe(true);
    expect(byId.nyc.timeStr).toBe('04:00');
    expect(byId.nyc.tzOffsetLabel).toBe('UTC-4');
    expect(byId.sf.timeStr).toBe('01:00');
    expect(byId.sf.tzOffsetLabel).toBe('UTC-7');
  });

  it('handles cross-day and cross-month boundaries', () => {
    const rows = calcWorldMeetingRows('2026-12-31', '23:30', 'hk', ['hk', 'tokyo', 'nyc']);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));
    expect(byId.tokyo.dateStr).toBe('2027-01-01');
    expect(byId.tokyo.timeStr).toBe('00:30');
    expect(byId.tokyo.dayLabel).toBe('翌日');
    expect(byId.nyc.dateStr).toBe('2026-12-31');
    expect(byId.nyc.timeStr).toBe('10:30');
  });

  it('returns empty array on invalid date/time and builds invite text', () => {
    expect(calcWorldMeetingRows('bad-date', '16:00', 'hk', ['hk'])).toEqual([]);
    const rows = calcWorldMeetingRows('2026-12-25', '16:00', 'hk', ['hk', 'london']);
    const text = buildMeetingInviteText('週會', rows);
    expect(text).toContain('週會');
    expect(text).toContain('香港(UTC+8)');
    expect(text).toContain('倫敦(UTC+0)');
  });
});
