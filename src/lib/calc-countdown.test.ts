import { describe, it, expect } from 'vitest';
import { calcDateDiff, calcAddDays } from './calc-countdown';

describe('calcCountdown', () => {
  it('未到日期倒數與已過日期顯示', () => {
    const future = calcDateDiff('2026-12-24', '2027-01-01');
    expect(future.valid).toBe(true);
    expect(future.diffDays).toBe(8);
    expect(future.label).toBe('仲有 8 日');
    expect(future.weeks).toBe(1);
    expect(future.remainDays).toBe(1);
    expect(future.hours).toBe(192);

    const past = calcDateDiff('2026-12-24', '2026-12-14');
    expect(past.diffDays).toBe(-10);
    expect(past.label).toBe('已過 10 日');
  });

  it('閏年 2 月 29 日正確處理', () => {
    const leap = calcDateDiff('2024-02-28', '2024-03-01');
    expect(leap.valid).toBe(true);
    expect(leap.diffDays).toBe(2);

    const invalidLeap = calcDateDiff('2027-02-29', '2027-03-01');
    expect(invalidLeap.valid).toBe(false);
  });

  it('日期加減跨年準確', () => {
    const plus = calcAddDays('2026-12-24', 10);
    expect(plus.valid).toBe(true);
    expect(plus.resultIso).toBe('2027-01-03');

    const minus = calcAddDays('2027-01-01', -10);
    expect(minus.valid).toBe(true);
    expect(minus.resultIso).toBe('2026-12-22');
  });
});
