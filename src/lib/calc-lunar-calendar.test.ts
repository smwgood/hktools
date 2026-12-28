import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildLunarShareText,
  buildLunarSummary,
  formatNextOccurrenceDisplay,
  getFixedFestival,
  getLeapMonth,
  getLunarDayName,
  getLunarMonthDays,
  getLunarMonthOptions,
  getNextLunarBirthday,
  lunarToSolar,
  solarToLunar,
} from './calc-lunar-calendar';

const KNOWN_DATES: Array<{
  solar: [number, number, number];
  lunar: [number, number, number, boolean];
  display: string;
  zodiac: string;
}> = [
  { solar: [1900, 1, 31], lunar: [1900, 1, 1, false], display: '庚子年正月初一', zodiac: '鼠' },
  { solar: [1949, 10, 1], lunar: [1949, 8, 10, false], display: '己丑年八月初十', zodiac: '牛' },
  { solar: [2000, 1, 1], lunar: [1999, 11, 25, false], display: '己卯年十一月廿五', zodiac: '兔' },
  { solar: [2023, 3, 22], lunar: [2023, 2, 1, true], display: '癸卯年閏二月初一', zodiac: '兔' },
  { solar: [2024, 2, 10], lunar: [2024, 1, 1, false], display: '甲辰年正月初一', zodiac: '龍' },
  { solar: [2025, 1, 29], lunar: [2025, 1, 1, false], display: '乙巳年正月初一', zodiac: '蛇' },
  { solar: [2026, 2, 16], lunar: [2025, 12, 29, false], display: '乙巳年臘月廿九', zodiac: '蛇' },
  { solar: [2026, 2, 17], lunar: [2026, 1, 1, false], display: '丙午年正月初一', zodiac: '馬' },
  { solar: [2026, 12, 25], lunar: [2026, 11, 17, false], display: '丙午年十一月十七', zodiac: '馬' },
  { solar: [2100, 12, 31], lunar: [2100, 12, 1, false], display: '庚申年臘月初一', zodiac: '猴' },
];

describe('calc-lunar-calendar', () => {
  it('accurately converts all 10 known benchmark dates in both directions', () => {
    for (const tc of KNOWN_DATES) {
      const [sy, sm, sd] = tc.solar;
      const [ly, lm, ld, isLeap] = tc.lunar;

      const s2l = solarToLunar({ year: sy, month: sm, day: sd });
      expect(s2l.valid, `${sy}-${sm}-${sd} s2l`).toBe(true);
      expect(s2l.data?.lunar).toEqual({ year: ly, month: lm, day: ld, isLeap });
      expect(s2l.data?.lunarDisplay).toBe(tc.display);
      expect(s2l.data?.zodiac).toBe(tc.zodiac);

      const l2s = lunarToSolar(ly, lm, ld, isLeap);
      expect(l2s.valid, `${ly}-${lm}-${ld} leap=${isLeap} l2s`).toBe(true);
      expect(l2s.data?.solar).toEqual({ year: sy, month: sm, day: sd });
      expect(l2s.data?.lunarDisplay).toBe(tc.display);
      expect(l2s.data?.zodiac).toBe(tc.zodiac);
    }
  });

  it('handles leap months and rejects non-existent leap months', () => {
    expect(getLeapMonth(2023)).toBe(2);
    expect(getLunarMonthOptions(2023).some((o) => o.value === '2L' && o.label === '閏二月')).toBe(true);

    expect(getLeapMonth(2024)).toBe(0);
    expect(getLunarMonthOptions(2024).some((o) => o.isLeap)).toBe(false);

    const invalidLeap = lunarToSolar(2024, 2, 1, true);
    expect(invalidLeap.valid).toBe(false);
    expect(invalidLeap.error).toContain('冇閏二月');
  });

  it('rejects day 30 in a 29-day small month', () => {
    expect(getLunarMonthDays(2025, 12, false)).toBe(29);
    const bad = lunarToSolar(2025, 12, 30, false);
    expect(bad.valid).toBe(false);
    expect(bad.error).toContain('廿九');
  });

  it('rejects invalid solar dates and out-of-range dates', () => {
    const bad = solarToLunar({ year: 2026, month: 2, day: 30 });
    expect(bad.valid).toBe(false);
    expect(bad.error).toBe('日期唔存在，請檢查年月日。');

    const backValid = solarToLunar({ year: 2026, month: 2, day: 28 });
    expect(backValid.valid).toBe(true);
    expect(backValid.data?.solarIso).toBe('2026-02-28');

    const tooEarly = solarToLunar({ year: 1900, month: 1, day: 30 });
    expect(tooEarly.valid).toBe(false);
    expect(tooEarly.error).toContain('1900-01-31');
    expect(tooEarly.error).toContain('2100-12-31');

    const tooLate = solarToLunar({ year: 2101, month: 1, day: 1 });
    expect(tooLate.valid).toBe(false);
    expect(tooLate.error).toContain('1900-01-31');
    expect(tooLate.error).toContain('2100-12-31');

    expect(lunarToSolar(2100, 12, 2, false).valid).toBe(false);
  });

  it('keeps related tools focused, clears native picker on invalid date, and styles disabled buttons', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/lunar-calendar.astro'), 'utf8');
    expect(page).toContain("relatedToolIds={['world-clock', 'lai-see-budget', 'festival-banquet']}");
    expect(page).not.toContain('home-maintenance');
    expect(page).toContain("solarPicker.value = ''");
    expect(page).toContain("solarPicker.setAttribute('aria-invalid', 'true')");

    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain('.btn:disabled');
    expect(layout).toContain('cursor: not-allowed');
    expect(layout).toContain('grayscale(100%)');
  });

  it('formats Hong Kong lunar day names accurately', () => {
    expect(getLunarDayName(1)).toBe('初一');
    expect(getLunarDayName(10)).toBe('初十');
    expect(getLunarDayName(15)).toBe('十五');
    expect(getLunarDayName(20)).toBe('二十');
    expect(getLunarDayName(25)).toBe('廿五');
    expect(getLunarDayName(30)).toBe('三十');
  });

  it('identifies fixed evergreen festivals including 除夕 on last day of 臘月', () => {
    expect(getFixedFestival({ year: 2026, month: 1, day: 1, isLeap: false })).toBe('春節');
    expect(getFixedFestival({ year: 2026, month: 1, day: 15, isLeap: false })).toBe('元宵');
    expect(getFixedFestival({ year: 2026, month: 5, day: 5, isLeap: false })).toBe('端午');
    expect(getFixedFestival({ year: 2026, month: 7, day: 7, isLeap: false })).toBe('七夕');
    expect(getFixedFestival({ year: 2026, month: 8, day: 15, isLeap: false })).toBe('中秋');
    expect(getFixedFestival({ year: 2026, month: 9, day: 9, isLeap: false })).toBe('重陽');
    expect(getFixedFestival({ year: 2026, month: 12, day: 8, isLeap: false })).toBe('臘八');
    // 2025 臘月 is 29 days -> 臘月廿九 is 除夕
    expect(getFixedFestival({ year: 2025, month: 12, day: 29, isLeap: false })).toBe('除夕');
    // Leap month should not trigger regular festival
    expect(getFixedFestival({ year: 2023, month: 2, day: 1, isLeap: true })).toBeNull();
  });

  it('computes next lunar birthday for normal, today, leap-fallback, and 30->29 fallback', () => {
    const today = { year: 2026, month: 12, day: 25 }; // 2026 丙午年冬月十七

    // Same day -> 今日就係
    const sameDay = getNextLunarBirthday({ year: 1990, month: 11, day: 17, isLeap: false }, today);
    expect(sameDay?.isToday).toBe(true);
    expect(sameDay?.daysUntil).toBe(0);
    expect(sameDay?.solar).toEqual(today);

    // Normal upcoming date in same lunar year (臘月初一 -> 2027-01-08)
    const normal = getNextLunarBirthday({ year: 2000, month: 12, day: 1, isLeap: false }, today);
    expect(normal?.isToday).toBe(false);
    expect(normal?.solar).toEqual({ year: 2027, month: 1, day: 8 });
    expect(normal?.note).toBeNull();

    // Leap month birthday when next occurrence year has no leap month (閏二月初一)
    const leap = getNextLunarBirthday({ year: 2023, month: 2, day: 1, isLeap: true }, today);
    expect(leap).not.toBeNull();
    expect(leap?.lunar.isLeap).toBe(false);
    expect(leap?.note).toContain('冇閏二月');
    expect(leap?.note).toContain('二月同日計');

    // Day 30 in 臘月 when 2026 臘月 has only 29 days
    expect(getLunarMonthDays(2026, 12, false)).toBe(29);
    const day30 = getNextLunarBirthday({ year: 2000, month: 12, day: 30, isLeap: false }, today);
    expect(day30?.lunar.day).toBe(29);
    expect(day30?.note).toContain('只有廿九');
  });

  it('deduplicates next-occurrence display across future-same, today, past, far-future, and leap cases', () => {
    const today = { year: 2026, month: 12, day: 25 };

    // 1. Future & same as selected: 2026-12-30 (冬月廿二), today 2026-12-25
    const futureSame = solarToLunar({ year: 2026, month: 12, day: 30 }, today).data!;
    const d1 = formatNextOccurrenceDisplay(futureSame)!;
    expect(d1.heading).toBe('下一次十一月廿二');
    expect(d1.value).toBe('就係上面呢日，距今日仲有5日');
    expect(d1.value).not.toContain('2026年12月30日');
    const c1 = buildLunarSummary(futureSame);
    expect((c1.match(/2026年12月30日/g) ?? []).length).toBe(1);
    expect(c1).toContain('下一次十一月廿二就係呢日，距今日仲有5日');
    expect(c1).not.toContain('http');
    const s1 = buildLunarShareText(futureSame);
    expect(s1).toContain(c1);
    expect((s1.match(/2026年12月30日/g) ?? []).length).toBe(1);
    expect((s1.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);

    // 2. Today matches selected: 2026-12-25 (冬月十七)
    const sameToday = solarToLunar(today, today).data!;
    const d2 = formatNextOccurrenceDisplay(sameToday)!;
    expect(d2.heading).toBe('下一次十一月十七');
    expect(d2.value).toBe('今日就係十一月十七');
    expect(d2.value).not.toContain('0日');
    expect(d2.value).not.toContain('2026年12月25日');
    const c2 = buildLunarSummary(sameToday);
    expect((c2.match(/2026年12月25日/g) ?? []).length).toBe(1);
    expect(c2).toContain('今日就係十一月十七');
    expect(c2).not.toContain('0日');

    // 3. Past selected date: 2026-02-17 (正月初一)
    const past = solarToLunar({ year: 2026, month: 2, day: 17 }, today).data!;
    const d3 = formatNextOccurrenceDisplay(past)!;
    expect(d3.heading).toBe('下一次正月初一');
    expect(d3.isSameAsSelected).toBe(false);
    expect(d3.value).toBe('2027年2月6日(星期六)・距今日仲有43日');
    expect(buildLunarSummary(past)).toContain('下一次正月初一：2027年2月6日(星期六)・距今日仲有43日');

    // 4. Far future date (2030 正月初一): next occurrence is still 2027-02-06, NOT 2030 or 2031
    const farFuture = lunarToSolar(2030, 1, 1, false, today).data!;
    const d4 = formatNextOccurrenceDisplay(farFuture)!;
    expect(d4.heading).toBe('下一次正月初一');
    expect(d4.isSameAsSelected).toBe(false);
    expect(d4.value).toBe('2027年2月6日(星期六)・距今日仲有43日');

    // 5. Leap month date (2023 閏二月初一): heading keeps 「閏」and note explains fallback
    const leap = lunarToSolar(2023, 2, 1, true, today).data!;
    const d5 = formatNextOccurrenceDisplay(leap)!;
    expect(d5.heading).toBe('下一次閏二月初一');
    expect(d5.note).toContain('冇閏二月');
    expect(d5.note).toContain('二月同日計');
    expect(buildLunarSummary(leap)).toContain('冇閏二月');
  });

  it('produces clean copy summary and UTM share text with single URL and no user date in URL', () => {
    const today = { year: 2026, month: 12, day: 25 };
    const res = solarToLunar({ year: 2026, month: 2, day: 17 }, today);
    expect(res.valid).toBe(true);
    const copy = buildLunarSummary(res.data!);
    expect(copy).toBe(
      '西曆：2026年2月17日(星期二)\n農曆：丙午年正月初一\n生肖：馬\n下一次正月初一：2027年2月6日(星期六)・距今日仲有43日'
    );
    expect(copy).not.toContain('852kit');
    expect(copy).not.toContain('http');

    const share = buildLunarShareText(res.data!);
    expect(share).toContain(copy);
    expect(share).toContain('你都查吓：');
    const url = 'https://www.852kit.com/tools/lunar-calendar/?utm_source=share&utm_medium=referral&utm_campaign=lunar-calendar';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    const parsedUrl = new URL(url);
    expect([...parsedUrl.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);
  });
});
