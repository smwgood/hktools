export interface WorldCity {
  id: string;
  name: string;
  flag: string;
  timeZone: string;
}

export interface CityTimeRow {
  city: WorldCity;
  timeText: string; // HH:mm
  dateText: string; // MM/DD
  weekdayText: string; // 週一..週日
  dayShift: -1 | 0 | 1;
  dayShiftLabel: '前一日' | '當日' | '翌日';
  offsetLabel: string; // e.g. GMT+8, GMT-5
}

export const DEFAULT_CITIES: WorldCity[] = [
  { id: 'hk', name: '香港', flag: '🇭🇰', timeZone: 'Asia/Hong_Kong' },
  { id: 'tokyo', name: '東京', flag: '🇯🇵', timeZone: 'Asia/Tokyo' },
  { id: 'taipei', name: '台北', flag: '🇹🇼', timeZone: 'Asia/Taipei' },
  { id: 'seoul', name: '首爾', flag: '🇰🇷', timeZone: 'Asia/Seoul' },
  { id: 'bangkok', name: '曼谷', flag: '🇹🇭', timeZone: 'Asia/Bangkok' },
  { id: 'london', name: '倫敦', flag: '🇬🇧', timeZone: 'Europe/London' },
  { id: 'ny', name: '紐約', flag: '🇺🇸', timeZone: 'America/New_York' },
  { id: 'sydney', name: '悉尼', flag: '🇦🇺', timeZone: 'Australia/Sydney' },
];

function getYmdInTz(date: Date, timeZone: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    y: Number(map.year),
    m: Number(map.m ?? map.month),
    d: Number(map.day),
  };
}

function getTzOffsetLabel(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : '';
  } catch {
    return '';
  }
}

/**
 * 將自訂「香港日期時間」字串（YYYY-MM-DDTHH:mm）轉為對應 UTC Date 物件
 * 香港全年 UTC+8，無夏令時間
 */
export function parseHongKongDateTime(localIso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec((localIso || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const utcMs = Date.UTC(year, month - 1, day, hour - 8, minute, 0);
  const dt = new Date(utcMs);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function formatHongKongInputValue(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Hong_Kong',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * 使用瀏覽器原生 Intl.DateTimeFormat 計算多地時差，精確處理夏令時間
 */
export function getWorldClockRows(
  referenceDate: Date,
  cities: WorldCity[] = DEFAULT_CITIES
): CityTimeRow[] {
  const hkYmd = getYmdInTz(referenceDate, 'Asia/Hong_Kong');
  const hkSerial = Date.UTC(hkYmd.y, hkYmd.m - 1, hkYmd.d);

  return cities.map((city) => {
    const timeText = new Intl.DateTimeFormat('en-GB', {
      timeZone: city.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(referenceDate);

    const cityYmd = getYmdInTz(referenceDate, city.timeZone);
    const citySerial = Date.UTC(cityYmd.y, cityYmd.m - 1, cityYmd.d);
    const diffDays = Math.round((citySerial - hkSerial) / 86400000);
    const dayShift: -1 | 0 | 1 = diffDays < 0 ? -1 : diffDays > 0 ? 1 : 0;
    const dayShiftLabel = dayShift === -1 ? '前一日' : dayShift === 1 ? '翌日' : '當日';

    const weekdayText = new Intl.DateTimeFormat('zh-HK', {
      timeZone: city.timeZone,
      weekday: 'short',
    }).format(referenceDate);

    const dateText = `${String(cityYmd.m).padStart(2, '0')}/${String(cityYmd.d).padStart(2, '0')}`;

    return {
      city,
      timeText: timeText.startsWith('24:') ? `00:${timeText.slice(3)}` : timeText,
      dateText,
      weekdayText,
      dayShift,
      dayShiftLabel,
      offsetLabel: getTzOffsetLabel(referenceDate, city.timeZone),
    };
  });
}
