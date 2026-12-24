import { describe, it, expect } from 'vitest';
import { calcWorkdayDiff, calcAddWorkdays } from './calc-workday';

describe('calcWorkday', () => {
  it('同一日包含/不包含首尾處理準確', () => {
    const inc = calcWorkdayDiff('2026-12-25', '2026-12-25', true); // Friday
    expect(inc.valid).toBe(true);
    expect(inc.totalDays).toBe(1);
    expect(inc.workDays).toBe(1);

    const exc = calcWorkdayDiff('2026-12-25', '2026-12-25', false);
    expect(exc.totalDays).toBe(0);
    expect(exc.workDays).toBe(0);
  });

  it('結束早於開始防錯', () => {
    const bad = calcWorkdayDiff('2026-12-30', '2026-12-25', true);
    expect(bad.valid).toBe(false);
    expect(bad.error).toContain('早過');
  });

  it('跨月跨年閏年與加N個工作日準確', () => {
    // 2024-02-28(Wed) to 2024-03-04(Mon), inclusive: Wed,Thu,Fri,Sat,Sun,Mon = 6 days, 4 workdays
    const leap = calcWorkdayDiff('2024-02-28', '2024-03-04', true);
    expect(leap.totalDays).toBe(6);
    expect(leap.weekendDays).toBe(2);
    expect(leap.workDays).toBe(4);

    // 2026-12-25(Fri) + 5 workdays => 2027-01-01(Fri)
    const added = calcAddWorkdays('2026-12-25', 5);
    expect(added.valid).toBe(true);
    expect(added.resultIso).toBe('2027-01-01');
  });
});
