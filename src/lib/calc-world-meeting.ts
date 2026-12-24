export interface TimezoneCity {
  id: string;
  label: string;
  tz: string;
  shortCode: string;
}

export const WORLD_MEETING_CITIES: TimezoneCity[] = [
  { id: 'hk', label: '香港', tz: 'Asia/Hong_Kong', shortCode: 'HKT' },
  { id: 'tokyo', label: '東京', tz: 'Asia/Tokyo', shortCode: 'JST' },
  { id: 'sg', label: '新加坡', tz: 'Asia/Singapore', shortCode: 'SGT' },
  { id: 'taipei', label: '台北', tz: 'Asia/Taipei', shortCode: 'CST' },
  { id: 'seoul', label: '首爾', tz: 'Asia/Seoul', shortCode: 'KST' },
  { id: 'bangkok', label: '曼谷', tz: 'Asia/Bangkok', shortCode: 'ICT' },
  { id: 'london', label: '倫敦', tz: 'Europe/London', shortCode: 'UK' },
  { id: 'berlin', label: '柏林', tz: 'Europe/Berlin', shortCode: 'CET' },
  { id: 'nyc', label: '紐約', tz: 'America/New_York', shortCode: 'ET' },
  { id: 'sf', label: '三藩市', tz: 'America/Los_Angeles', shortCode: 'PT' },
  { id: 'vancouver', label: '溫哥華', tz: 'America/Vancouver', shortCode: 'PT' },
  { id: 'sydney', label: '悉尼', tz: 'Australia/Sydney', shortCode: 'AET' },
  { id: 'auckland', label: '奧克蘭', tz: 'Pacific/Auckland', shortCode: 'NZT' },
];

export const DEFAULT_SELECTED_CITY_IDS = ['hk', 'tokyo', 'london', 'nyc', 'sf'];

export interface MeetingCityRow {
  city: TimezoneCity;
  dateStr: string;
  timeStr: string;
  weekday: string;
  dayDiff: number;
  dayLabel: string;
  isWorkingHours: boolean;
  tzOffsetLabel: string;
}

const WEEKDAY_MAP: Record<string, string> = {
  Sun: '星期日',
  Mon: '星期一',
  Tue: '星期二',
  Wed: '星期三',
  Thu: '星期四',
  Fri: '星期五',
  Sat: '星期六',
};

function getWallParts(utcDate: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(utcDate);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    year: Number(pick('year')),
    month: Number(pick('month')),
    day: Number(pick('day')),
    hour: Number(pick('hour')) % 24,
    minute: Number(pick('minute')),
    second: Number(pick('second')),
    weekdayShort: pick('weekday'),
  };
}

function getTimeZoneOffsetMinutes(utcDate: Date, timeZone: string): number {
  const p = getWallParts(utcDate, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - utcDate.getTime()) / 60000);
}

function formatOffsetLabel(offsetMin: number): string {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

export function resolveBaseInstant(dateStr: string, timeStr: string, baseTz: string): Date | null {
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const tMatch = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!dMatch || !tMatch) return null;

  const year = Number(dMatch[1]);
  const month = Number(dMatch[2]);
  const day = Number(dMatch[3]);
  const hour = Number(tMatch[1]);
  const minute = Number(tMatch[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  const guessUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const offset1 = getTimeZoneOffsetMinutes(new Date(guessUtcMs), baseTz);
  const firstPassMs = guessUtcMs - offset1 * 60000;
  const offset2 = getTimeZoneOffsetMinutes(new Date(firstPassMs), baseTz);
  const finalMs = guessUtcMs - offset2 * 60000;
  return new Date(finalMs);
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function calcWorldMeetingRows(
  baseDateStr: string,
  baseTimeStr: string,
  baseCityId: string,
  selectedCityIds: string[]
): MeetingCityRow[] {
  const baseCity = WORLD_MEETING_CITIES.find((c) => c.id === baseCityId) ?? WORLD_MEETING_CITIES[0];
  const instant = resolveBaseInstant(baseDateStr, baseTimeStr, baseCity.tz);
  if (!instant) return [];

  const baseParts = getWallParts(instant, baseCity.tz);
  const baseDayNum = dayNumber(baseParts.year, baseParts.month, baseParts.day);

  const uniqueIds = Array.from(new Set(selectedCityIds));
  const rows: MeetingCityRow[] = [];

  for (const id of uniqueIds) {
    const city = WORLD_MEETING_CITIES.find((c) => c.id === id);
    if (!city) continue;
    const p = getWallParts(instant, city.tz);
    const localDayNum = dayNumber(p.year, p.month, p.day);
    const dayDiff = localDayNum - baseDayNum;
    const dayLabel = dayDiff === 0 ? '當日' : dayDiff === 1 ? '翌日' : dayDiff === -1 ? '前一日' : dayDiff > 1 ? `+${dayDiff}日` : `${dayDiff}日`;
    const offsetMin = getTimeZoneOffsetMinutes(instant, city.tz);
    const isWorkingHours = p.hour >= 9 && p.hour < 18;

    rows.push({
      city,
      dateStr: `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`,
      timeStr: `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`,
      weekday: WEEKDAY_MAP[p.weekdayShort] ?? p.weekdayShort,
      dayDiff,
      dayLabel,
      isWorkingHours,
      tzOffsetLabel: formatOffsetLabel(offsetMin),
    });
  }

  return rows;
}

export function buildMeetingInviteText(title: string, rows: MeetingCityRow[]): string {
  if (rows.length === 0) return '';
  const heading = title.trim() ? `【${title.trim()}】會議時間對照` : '【會議時間對照】';
  const lines = rows.map((r) => {
    const mark = r.isWorkingHours ? '辦公時間' : '非辦公時間';
    return `${r.city.label}(${r.tzOffsetLabel})：${r.dateStr} ${r.timeStr}(${r.weekday}・${mark})`;
  });
  return [heading, ...lines].join('\n');
}
