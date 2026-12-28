import { buildResultShareText } from './share';

/**
 * 農曆／西曆互換及生肖干支核心（純前端、無外部API、date-only UTC整數日數運算）
 *
 * 資料來源：經典農曆年份位元編碼表（LUNAR_INFO，1900-2100共201年，源自香港天文台／紫金山天文台標準農曆置閏與大小月數據之通用公有領域編碼）。
 * 支援西曆範圍：1900-01-31 至 2100-12-31（含首尾兩日）。
 *
 * 位元定義（每個整數對應一個農曆年，索引 = year - 1900）：
 * - bits 0..3 (& 0x0f)：閏月月份（0 = 無閏月，1..12 = 閏該月）
 * - bit 16 (& 0x10000)：閏月日數（1 = 30日，0 = 29日）
 * - bits 4..15 (0x8000 >> (month - 1))：正月初一至臘月大小月（1 = 30日，0 = 29日）
 */

export const MIN_SOLAR = { year: 1900, month: 1, day: 31 } as const;
export const MAX_SOLAR = { year: 2100, month: 12, day: 31 } as const;
export const MIN_LUNAR_YEAR = 1900;
export const MAX_LUNAR_YEAR = 2100;

export const LUNAR_INFO: readonly number[] = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2, // 1900-1909
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977, // 1910-1919
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, // 1920-1929
  0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950, // 1930-1939
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, // 1940-1949
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5d0, 0x14573, 0x052d0, 0x0a9a8, 0x0e950, 0x06aa0, // 1950-1959
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, // 1960-1969
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6, // 1970-1979
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570, // 1980-1989
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0, // 1990-1999
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, // 2000-2009
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930, // 2010-2019
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, // 2020-2029
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, // 2030-2039
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, // 2040-2049
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, // 2050-2059
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, // 2060-2069
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, // 2070-2079
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, // 2080-2089
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252, // 2090-2099
  0x0d520, // 2100
];

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'] as const;

export const LUNAR_MONTH_NAMES = [
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '臘月',
] as const;

const WEEKDAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'] as const;

const DAY_DIGIT = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] as const;

export interface SolarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export interface LunarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..30
  isLeap: boolean;
}

export interface NextLunarBirthday {
  solar: SolarDate;
  lunar: LunarDate;
  daysUntil: number;
  isToday: boolean;
  note: string | null;
}

export interface CalendarConversion {
  solar: SolarDate;
  solarIso: string;
  solarDisplay: string;
  weekday: string;
  lunar: LunarDate;
  lunarMonthName: string;
  lunarDayName: string;
  lunarDisplay: string;
  ganzhi: string;
  zodiac: string;
  festival: string | null;
  nextOccurrence: NextLunarBirthday | null;
}

export interface ConversionResult {
  valid: boolean;
  error?: string;
  data?: CalendarConversion;
  adjustedNote?: string;
}

const MS_PER_DAY = 86400000;
const BASE_UTC_DAYS = Date.UTC(1900, 0, 31) / MS_PER_DAY;
const MIN_UTC_DAYS = Date.UTC(MIN_SOLAR.year, MIN_SOLAR.month - 1, MIN_SOLAR.day) / MS_PER_DAY;
const MAX_UTC_DAYS = Date.UTC(MAX_SOLAR.year, MAX_SOLAR.month - 1, MAX_SOLAR.day) / MS_PER_DAY;

export function toUtcDays(s: SolarDate): number {
  return Date.UTC(s.year, s.month - 1, s.day) / MS_PER_DAY;
}

export function fromUtcDays(days: number): SolarDate {
  const dt = new Date(days * MS_PER_DAY);
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

export function getWeekdayName(s: SolarDate): string {
  const dt = new Date(Date.UTC(s.year, s.month - 1, s.day));
  return WEEKDAY_NAMES[dt.getUTCDay()];
}

export function formatSolarIso(s: SolarDate): string {
  return `${String(s.year).padStart(4, '0')}-${String(s.month).padStart(2, '0')}-${String(s.day).padStart(2, '0')}`;
}

export function formatSolarDisplay(s: SolarDate): string {
  return `${s.year}年${s.month}月${s.day}日(${getWeekdayName(s)})`;
}

export function parseSolarIso(iso: string): SolarDate | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(iso.trim());
  if (!m) return null;
  return {
    year: parseInt(m[1], 10),
    month: parseInt(m[2], 10),
    day: parseInt(m[3], 10),
  };
}

export function isValidSolarDate(s: SolarDate): boolean {
  if (!Number.isInteger(s.year) || !Number.isInteger(s.month) || !Number.isInteger(s.day)) {
    return false;
  }
  if (s.month < 1 || s.month > 12 || s.day < 1 || s.day > 31) return false;
  const dt = new Date(Date.UTC(s.year, s.month - 1, s.day));
  return (
    dt.getUTCFullYear() === s.year &&
    dt.getUTCMonth() + 1 === s.month &&
    dt.getUTCDate() === s.day
  );
}

export function isSolarInRange(s: SolarDate): boolean {
  if (!isValidSolarDate(s)) return false;
  const d = toUtcDays(s);
  return d >= MIN_UTC_DAYS && d <= MAX_UTC_DAYS;
}

export function getTodayInHongKong(now: Date = new Date()): SolarDate {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Hong_Kong',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = fmt.formatToParts(now);
  const year = parseInt(parts.find((p) => p.type === 'year')?.value || '2026', 10);
  const month = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
  const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
  return { year, month, day };
}

export function getLeapMonth(lunarYear: number): number {
  if (lunarYear < MIN_LUNAR_YEAR || lunarYear > MAX_LUNAR_YEAR) return 0;
  return LUNAR_INFO[lunarYear - MIN_LUNAR_YEAR] & 0x0f;
}

export function getLeapMonthDays(lunarYear: number): number {
  if (getLeapMonth(lunarYear) === 0) return 0;
  return (LUNAR_INFO[lunarYear - MIN_LUNAR_YEAR] & 0x10000) !== 0 ? 30 : 29;
}

export function getLunarMonthDays(lunarYear: number, month: number, isLeap = false): number {
  if (lunarYear < MIN_LUNAR_YEAR || lunarYear > MAX_LUNAR_YEAR) return 0;
  if (month < 1 || month > 12) return 0;
  if (isLeap) {
    return getLeapMonth(lunarYear) === month ? getLeapMonthDays(lunarYear) : 0;
  }
  return (LUNAR_INFO[lunarYear - MIN_LUNAR_YEAR] & (0x10000 >> month)) !== 0 ? 30 : 29;
}

export function getLunarYearDays(lunarYear: number): number {
  if (lunarYear < MIN_LUNAR_YEAR || lunarYear > MAX_LUNAR_YEAR) return 0;
  let sum = 348; // 12 months * 29 days
  const info = LUNAR_INFO[lunarYear - MIN_LUNAR_YEAR];
  for (let i = 0x8000; i > 0x08; i >>= 1) {
    if ((info & i) !== 0) sum += 1;
  }
  return sum + getLeapMonthDays(lunarYear);
}

export function getLunarMonthName(month: number, isLeap = false): string {
  const base = LUNAR_MONTH_NAMES[month - 1] ?? '';
  return isLeap ? `閏${base}` : base;
}

export function getLunarDayName(day: number): string {
  if (day < 1 || day > 30) return '';
  if (day === 10) return '初十';
  if (day === 20) return '二十';
  if (day === 30) return '三十';
  const tens = Math.floor(day / 10);
  const ones = day % 10;
  if (tens === 0) return `初${DAY_DIGIT[ones - 1]}`;
  if (tens === 1) return `十${DAY_DIGIT[ones - 1]}`;
  return `廿${DAY_DIGIT[ones - 1]}`;
}

export function getGanzhiYear(lunarYear: number): string {
  const idx = ((lunarYear - 4) % 60 + 60) % 60;
  return `${HEAVENLY_STEMS[idx % 10]}${EARTHLY_BRANCHES[idx % 12]}`;
}

export function getZodiacYear(lunarYear: number): string {
  const idx = ((lunarYear - 4) % 12 + 12) % 12;
  return ZODIAC_ANIMALS[idx];
}

export function getFixedFestival(lunar: LunarDate): string | null {
  if (lunar.isLeap) return null;
  if (lunar.month === 1 && lunar.day === 1) return '春節';
  if (lunar.month === 1 && lunar.day === 15) return '元宵';
  if (lunar.month === 5 && lunar.day === 5) return '端午';
  if (lunar.month === 7 && lunar.day === 7) return '七夕';
  if (lunar.month === 8 && lunar.day === 15) return '中秋';
  if (lunar.month === 9 && lunar.day === 9) return '重陽';
  if (lunar.month === 12 && lunar.day === 8) return '臘八';
  if (lunar.month === 12) {
    const lastDay = getLunarMonthDays(lunar.year, 12, false);
    if (lastDay > 0 && lunar.day === lastDay) return '除夕';
  }
  return null;
}

function solarToLunarRaw(s: SolarDate): LunarDate | null {
  if (!isValidSolarDate(s)) return null;
  const targetDays = toUtcDays(s);
  if (targetDays < MIN_UTC_DAYS || targetDays > MAX_UTC_DAYS) return null;

  let offset = targetDays - BASE_UTC_DAYS;
  let lunarYear = MIN_LUNAR_YEAR;

  while (lunarYear <= MAX_LUNAR_YEAR) {
    const yDays = getLunarYearDays(lunarYear);
    if (offset < yDays) break;
    offset -= yDays;
    lunarYear += 1;
  }

  const leap = getLeapMonth(lunarYear);
  let isLeap = false;
  let month = 1;

  for (let m = 1; m <= 12; m += 1) {
    const days = getLunarMonthDays(lunarYear, m, false);
    if (offset < days) {
      month = m;
      isLeap = false;
      break;
    }
    offset -= days;

    if (leap === m) {
      const leapDays = getLeapMonthDays(lunarYear);
      if (offset < leapDays) {
        month = m;
        isLeap = true;
        break;
      }
      offset -= leapDays;
    }
  }

  return { year: lunarYear, month, day: offset + 1, isLeap };
}

export function solarToLunar(s: SolarDate, todaySolar?: SolarDate): ConversionResult {
  if (!isValidSolarDate(s)) {
    return { valid: false, error: '日期唔存在，請檢查年月日。' };
  }
  const targetDays = toUtcDays(s);
  if (targetDays < MIN_UTC_DAYS || targetDays > MAX_UTC_DAYS) {
    return {
      valid: false,
      error: '只支援西曆1900-01-31至2100-12-31。',
    };
  }

  const lunar = solarToLunarRaw(s);
  if (!lunar) {
    return { valid: false, error: '只支援西曆1900-01-31至2100-12-31。' };
  }
  return {
    valid: true,
    data: buildCalendarConversion(s, lunar, todaySolar),
  };
}

export function lunarToSolar(
  lunarYear: number,
  month: number,
  day: number,
  isLeap = false,
  todaySolar?: SolarDate
): ConversionResult {
  if (!Number.isInteger(lunarYear) || lunarYear < MIN_LUNAR_YEAR || lunarYear > MAX_LUNAR_YEAR) {
    return { valid: false, error: '只支援農曆1900年至2100年(對應西曆1900-01-31至2100-12-31)。' };
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return { valid: false, error: '農曆月份必須係正月至臘月。' };
  }
  if (isLeap && getLeapMonth(lunarYear) !== month) {
    return {
      valid: false,
      error: `${lunarYear}年冇${getLunarMonthName(month, true)}，請揀其他月份。`,
    };
  }

  const maxDay = getLunarMonthDays(lunarYear, month, isLeap);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    const mName = getLunarMonthName(month, isLeap);
    return {
      valid: false,
      error: `${lunarYear}年${mName}只有${getLunarDayName(maxDay)}(${maxDay}日)，唔存在${getLunarDayName(day) || `${day}日`}。`,
    };
  }

  let offset = 0;
  for (let y = MIN_LUNAR_YEAR; y < lunarYear; y += 1) {
    offset += getLunarYearDays(y);
  }

  const leap = getLeapMonth(lunarYear);
  for (let m = 1; m < month; m += 1) {
    offset += getLunarMonthDays(lunarYear, m, false);
    if (leap === m) {
      offset += getLeapMonthDays(lunarYear);
    }
  }

  if (isLeap) {
    offset += getLunarMonthDays(lunarYear, month, false);
  }
  offset += day - 1;

  const solar = fromUtcDays(BASE_UTC_DAYS + offset);
  if (!isSolarInRange(solar)) {
    return {
      valid: false,
      error: '換算後西曆日期超出支援範圍(1900-01-31至2100-12-31)。',
    };
  }

  const lunar: LunarDate = { year: lunarYear, month, day, isLeap };
  return {
    valid: true,
    data: buildCalendarConversion(solar, lunar, todaySolar),
  };
}

export function getNextLunarBirthday(
  lunar: LunarDate,
  todaySolar: SolarDate = getTodayInHongKong()
): NextLunarBirthday | null {
  if (!isSolarInRange(todaySolar)) return null;
  const todayLunar = solarToLunarRaw(todaySolar);
  if (!todayLunar) return null;

  const todayDays = toUtcDays(todaySolar);
  const startYear = todayLunar.year;
  const plainMonthName = getLunarMonthName(lunar.month, false);
  const leapMonthName = getLunarMonthName(lunar.month, true);

  for (let y = startYear; y <= MAX_LUNAR_YEAR; y += 1) {
    let targetIsLeap = lunar.isLeap;
    const notes: string[] = [];

    if (lunar.isLeap && getLeapMonth(y) !== lunar.month) {
      targetIsLeap = false;
      notes.push(`該年冇${leapMonthName}，以${plainMonthName}同日計`);
    }

    const maxDay = getLunarMonthDays(y, lunar.month, targetIsLeap);
    if (maxDay === 0) continue;

    let targetDay = lunar.day;
    if (targetDay > maxDay) {
      targetDay = maxDay;
      notes.push(`該月只有廿九，以廿九計`);
    }

    const cand = lunarToSolarRaw(y, lunar.month, targetDay, targetIsLeap);
    if (!cand || !isSolarInRange(cand)) continue;

    const candDays = toUtcDays(cand);
    if (candDays >= todayDays) {
      return {
        solar: cand,
        lunar: { year: y, month: lunar.month, day: targetDay, isLeap: targetIsLeap },
        daysUntil: candDays - todayDays,
        isToday: candDays === todayDays,
        note: notes.length > 0 ? notes.join('；') : null,
      };
    }
  }

  return null;
}

function lunarToSolarRaw(
  lunarYear: number,
  month: number,
  day: number,
  isLeap: boolean
): SolarDate | null {
  if (lunarYear < MIN_LUNAR_YEAR || lunarYear > MAX_LUNAR_YEAR) return null;
  let offset = 0;
  for (let y = MIN_LUNAR_YEAR; y < lunarYear; y += 1) {
    offset += getLunarYearDays(y);
  }
  const leap = getLeapMonth(lunarYear);
  for (let m = 1; m < month; m += 1) {
    offset += getLunarMonthDays(lunarYear, m, false);
    if (leap === m) offset += getLeapMonthDays(lunarYear);
  }
  if (isLeap) offset += getLunarMonthDays(lunarYear, month, false);
  offset += day - 1;
  return fromUtcDays(BASE_UTC_DAYS + offset);
}

export function buildCalendarConversion(
  solar: SolarDate,
  lunar: LunarDate,
  todaySolar?: SolarDate
): CalendarConversion {
  const ganzhi = getGanzhiYear(lunar.year);
  const zodiac = getZodiacYear(lunar.year);
  const lunarMonthName = getLunarMonthName(lunar.month, lunar.isLeap);
  const lunarDayName = getLunarDayName(lunar.day);
  const lunarDisplay = `${ganzhi}年${lunarMonthName}${lunarDayName}`;
  const weekday = getWeekdayName(solar);

  return {
    solar,
    solarIso: formatSolarIso(solar),
    solarDisplay: formatSolarDisplay(solar),
    weekday,
    lunar,
    lunarMonthName,
    lunarDayName,
    lunarDisplay,
    ganzhi,
    zodiac,
    festival: getFixedFestival(lunar),
    nextOccurrence: getNextLunarBirthday(lunar, todaySolar),
  };
}

export interface NextOccurrenceDisplay {
  heading: string;
  value: string;
  copyLine: string;
  note: string | null;
  isSameAsSelected: boolean;
  isToday: boolean;
}

export function formatNextOccurrenceDisplay(
  data: CalendarConversion
): NextOccurrenceDisplay | null {
  const nxt = data.nextOccurrence;
  if (!nxt) return null;

  const monthDayLabel = `${data.lunarMonthName}${data.lunarDayName}`;
  const heading = `下一次${monthDayLabel}`;
  const nextIso = formatSolarIso(nxt.solar);
  const isSameAsSelected = nextIso === data.solarIso;

  if (nxt.isToday) {
    return {
      heading,
      value: `今日就係${monthDayLabel}`,
      copyLine: `今日就係${monthDayLabel}`,
      note: nxt.note,
      isSameAsSelected,
      isToday: true,
    };
  }

  if (isSameAsSelected) {
    return {
      heading,
      value: `就係上面呢日，距今日仲有${nxt.daysUntil}日`,
      copyLine: `下一次${monthDayLabel}就係呢日，距今日仲有${nxt.daysUntil}日`,
      note: nxt.note,
      isSameAsSelected: true,
      isToday: false,
    };
  }

  const nextDateStr = formatSolarDisplay(nxt.solar);
  return {
    heading,
    value: `${nextDateStr}・距今日仲有${nxt.daysUntil}日`,
    copyLine: `下一次${monthDayLabel}：${nextDateStr}・距今日仲有${nxt.daysUntil}日`,
    note: nxt.note,
    isSameAsSelected: false,
    isToday: false,
  };
}

export function buildLunarSummary(data: CalendarConversion): string {
  const base = `西曆：${data.solarDisplay}\n農曆：${data.lunarDisplay}\n生肖：${data.zodiac}`;
  const nextDisplay = formatNextOccurrenceDisplay(data);
  if (!nextDisplay) return base;
  const noteSuffix = nextDisplay.note ? `(${nextDisplay.note})` : '';
  return `${base}\n${nextDisplay.copyLine}${noteSuffix}`;
}

export function buildLunarShareText(data: CalendarConversion): string {
  return buildResultShareText({
    icon: '🗓️',
    title: '農曆西曆互換',
    resultText: buildLunarSummary(data),
    cta: '你都查吓：',
    slug: 'lunar-calendar',
    url: '/tools/lunar-calendar/',
  });
}

export function getLunarMonthOptions(lunarYear: number): Array<{
  value: string;
  month: number;
  isLeap: boolean;
  label: string;
}> {
  const leap = getLeapMonth(lunarYear);
  const opts: Array<{ value: string; month: number; isLeap: boolean; label: string }> = [];
  for (let m = 1; m <= 12; m += 1) {
    opts.push({
      value: `${m}`,
      month: m,
      isLeap: false,
      label: getLunarMonthName(m, false),
    });
    if (leap === m) {
      opts.push({
        value: `${m}L`,
        month: m,
        isLeap: true,
        label: getLunarMonthName(m, true),
      });
    }
  }
  return opts;
}
