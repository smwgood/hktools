import { describe, it, expect } from 'vitest';
import { findNextHoliday, buildLeaveStrategies } from './calc-hk-holidays';
import holidays2027 from '../data/hk-holidays-2027.json';

describe('calcHkHolidays', () => {
  it('倒數距離下一個紅日仲有幾多日', () => {
    const res = findNextHoliday(holidays2027, '2026-12-24');
    expect(res).not.toBeNull();
    expect(res!.holiday.date).toBe('2027-01-01');
    expect(res!.daysUntil).toBe(8);

    const sameDay = findNextHoliday(holidays2027, '2027-01-01');
    expect(sameDay!.daysUntil).toBe(0);

    const afterAll = findNextHoliday(holidays2027, '2027-12-31');
    expect(afterAll).toBeNull();
  });

  it('2027 年清單共有 17 日公眾假期', () => {
    expect(holidays2027.length).toBe(17);
  });

  it('自動產生連假／請假攻略（包含元旦、農曆新年、復活節連清明等）', () => {
    const strategies = buildLeaveStrategies(holidays2027, 4);
    expect(strategies.length).toBeGreaterThan(5);

    // 佛誕（2027-05-13 星期四）請 1 日（05/14 星期五）→ 放 4 日（05/13-05/16）
    const buddha = strategies.find(
      (s) => s.leaveDays === 1 && s.leaveDates.includes('05/14')
    );
    expect(buddha).toBeDefined();
    expect(buddha!.totalDaysOff).toBe(4);

    // 復活節（03/26-03/29）請 4 日（03/30-04/02）連清明（04/05）→ 放 11 日
    const easterQingming = strategies.find(
      (s) => s.periodLabel === '03/26 - 04/05' && s.leaveDays === 4
    );
    expect(easterQingming).toBeDefined();
    expect(easterQingming!.totalDaysOff).toBe(11);
  });

  it('空假期陣列回傳空結果唔會 crash', () => {
    expect(findNextHoliday([], '2027-01-01')).toBeNull();
    expect(buildLeaveStrategies([])).toEqual([]);
  });
});
