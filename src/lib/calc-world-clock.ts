export interface WorldCity {
  id: string;
  name: string;
  flag: string;
  timeZone: string;
  pinned?: boolean;
}

export interface CityPreset {
  id: string;
  label: string;
  cityIds: string[];
}

export interface DstInfo {
  isDst: boolean;
  hasDst: boolean;
  nextTransitionDate: string | null; // D/M
  nextTransitionLabel: string | null; // e.g. '下次轉鐘：28/3'
  transitionWarning: string | null; // ±7 days warning
}

export interface CallStatus {
  level: 'ok' | 'caution' | 'avoid';
  label: string;
}

export interface CityTimeRow {
  city: WorldCity;
  timeText: string; // HH:mm or 12h
  time24Text: string; // HH:mm
  localHour: number;
  dateText: string; // D/M (英式日期)
  weekdayText: string; // 星期一..星期日
  dayShift: -1 | 0 | 1;
  dayShiftLabel: '前一日' | '當日' | '翌日';
  offsetMinutes: number;
  diffFromHkMinutes: number;
  diffFromHkLabel: string; // 快香港1小時 / 慢香港7小時 / 同香港一樣
  offsetLabel: string; // e.g. GMT+8, GMT-5
  dst: DstInfo;
  callStatus: CallStatus;
}

export interface CityTimeGroup {
  key: string;
  hasPinned: boolean;
  diffFromHkMinutes: number;
  diffFromHkLabel: string;
  timeText: string;
  time24Text: string;
  dateText: string;
  weekdayText: string;
  dayShift: -1 | 0 | 1;
  dayShiftLabel: '前一日' | '當日' | '翌日';
  offsetLabel: string;
  dst: DstInfo;
  callStatus: CallStatus;
  rows: CityTimeRow[];
}

export interface MeetingSlot {
  hkHour: number; // 0..23
  hkDateText: string;
  cityHours: Array<{
    cityId: string;
    cityName: string;
    localHour: number;
    timeText: string;
    dayShiftLabel: '前一日' | '當日' | '翌日';
    inWorkHours: boolean; // 09:00–17:59
  }>;
  overlapCount: number;
  allOverlap: boolean;
}

export interface FlightArrivalResult {
  valid: boolean;
  error?: string;
  departHkText: string;
  departHkDate: string;
  destCity: WorldCity;
  arriveLocalTime: string;
  arriveLocalDate: string;
  arriveLocalWeekday: string;
  arriveHkTime: string;
  arriveHkDate: string;
  dayDiff: number;
  dayDiffLabel: string; // 當日 / 翌日 / +2日 / 前一日
  durationLabel: string;
}

export const ALL_CITIES: WorldCity[] = [
  { id: 'hk', name: '香港', flag: '🇭🇰', timeZone: 'Asia/Hong_Kong', pinned: true },
  { id: 'shenzhen', name: '深圳', flag: '🇨🇳', timeZone: 'Asia/Shanghai' },
  { id: 'guangzhou', name: '廣州', flag: '🇨🇳', timeZone: 'Asia/Shanghai' },
  { id: 'macau', name: '澳門', flag: '🇲🇴', timeZone: 'Asia/Macau' },
  { id: 'shanghai', name: '上海', flag: '🇨🇳', timeZone: 'Asia/Shanghai' },
  { id: 'beijing', name: '北京', flag: '🇨🇳', timeZone: 'Asia/Shanghai' },
  { id: 'tokyo', name: '東京', flag: '🇯🇵', timeZone: 'Asia/Tokyo' },
  { id: 'osaka', name: '大阪', flag: '🇯🇵', timeZone: 'Asia/Tokyo' },
  { id: 'taipei', name: '台北', flag: '🇹🇼', timeZone: 'Asia/Taipei' },
  { id: 'seoul', name: '首爾', flag: '🇰🇷', timeZone: 'Asia/Seoul' },
  { id: 'bangkok', name: '曼谷', flag: '🇹🇭', timeZone: 'Asia/Bangkok' },
  { id: 'singapore', name: '新加坡', flag: '🇸🇬', timeZone: 'Asia/Singapore' },
  { id: 'kuala-lumpur', name: '吉隆坡', flag: '🇲🇾', timeZone: 'Asia/Kuala_Lumpur' },
  { id: 'london', name: '倫敦', flag: '🇬🇧', timeZone: 'Europe/London' },
  { id: 'manchester', name: '曼徹斯特', flag: '🇬🇧', timeZone: 'Europe/London' },
  { id: 'ny', name: '紐約', flag: '🇺🇸', timeZone: 'America/New_York' },
  { id: 'toronto', name: '多倫多', flag: '🇨🇦', timeZone: 'America/Toronto' },
  { id: 'vancouver', name: '溫哥華', flag: '🇨🇦', timeZone: 'America/Vancouver' },
  { id: 'sydney', name: '悉尼', flag: '🇦🇺', timeZone: 'Australia/Sydney' },
];

export const DEFAULT_CITY_IDS = ['hk', 'tokyo', 'taipei', 'seoul', 'bangkok', 'london', 'ny', 'sydney'];

export const CITY_BY_ID: Record<string, WorldCity> = Object.fromEntries(
  ALL_CITIES.map((c) => [c.id, c])
);

export const DEFAULT_CITIES: WorldCity[] = DEFAULT_CITY_IDS.map((id) => CITY_BY_ID[id]);

export const CITY_PRESETS: CityPreset[] = [
  { id: 'default', label: '預設8地', cityIds: DEFAULT_CITY_IDS },
  { id: 'gba', label: '大灣區', cityIds: ['hk', 'shenzhen', 'guangzhou', 'macau'] },
  { id: 'travel', label: '港人旅遊', cityIds: ['hk', 'osaka', 'tokyo', 'taipei', 'seoul', 'bangkok', 'singapore', 'kuala-lumpur'] },
  { id: 'family', label: '親友移民', cityIds: ['hk', 'toronto', 'vancouver', 'manchester', 'london', 'sydney'] },
  { id: 'business', label: '商務', cityIds: ['hk', 'shanghai', 'beijing', 'london', 'ny'] },
];

export function normalizeSavedCityIds(ids: unknown): string[] {
  const arr = Array.isArray(ids) ? ids : DEFAULT_CITY_IDS;
  const seen = new Set<string>();
  const out: string[] = ['hk'];
  seen.add('hk');
  for (const id of arr) {
    if (typeof id === 'string' && id in CITY_BY_ID && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function getCitiesByIds(ids: string[]): WorldCity[] {
  return normalizeSavedCityIds(ids).map((id) => CITY_BY_ID[id]);
}

function getPartsInTz(date: Date, timeZone: string): {
  y: number;
  m: number;
  d: number;
  hour: number;
  minute: number;
  second: number;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const rawH = Number(map.hour);
  return {
    y: Number(map.year),
    m: Number(map.month),
    d: Number(map.day),
    hour: rawH === 24 ? 0 : rawH,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

export function getOffsetMinutes(date: Date, timeZone: string): number {
  const p = getPartsInTz(date, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.hour, p.minute, p.second);
  const actualUtc = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - actualUtc) / 60000);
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

export function formatDiffFromHk(diffMinutes: number): string {
  if (diffMinutes === 0) return '同香港一樣';
  const ahead = diffMinutes > 0;
  const abs = Math.abs(diffMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  const unitText = mins > 0 ? `${hrs}小時${mins}分` : `${hrs}小時`;
  return ahead ? `快香港${unitText}` : `慢香港${unitText}`;
}

export function formatShortDiff(diffMinutes: number): string {
  if (diffMinutes === 0) return '同香港一樣';
  const abs = Math.abs(diffMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  const unitText = mins > 0 ? `${hrs}小時${mins}分` : `${hrs}小時`;
  return diffMinutes > 0 ? `快${unitText}` : `慢${unitText}`;
}

export function formatCityTime(date: Date, timeZone: string, use12h = false): string {
  if (!use12h) {
    const text = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return text.startsWith('24:') ? `00:${text.slice(3)}` : text;
  }
  const p = getPartsInTz(date, timeZone);
  const period = p.hour < 12 ? '上午' : '下午';
  const h12 = p.hour % 12 === 0 ? 12 : p.hour % 12;
  const mm = String(p.minute).padStart(2, '0');
  return `${period}${h12}:${mm}`;
}

function getTransitionExactDate(beforeMs: number, afterMs: number, timeZone: string): Date {
  const beforeOff = getOffsetMinutes(new Date(beforeMs), timeZone);
  let lo = beforeMs;
  let hi = afterMs;
  while (hi - lo > 60000) {
    const mid = Math.floor((lo + hi) / 2);
    if (getOffsetMinutes(new Date(mid), timeZone) === beforeOff) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

export function getDstInfo(date: Date, timeZone: string): DstInfo {
  const year = getPartsInTz(date, timeZone).y;
  const janOff = getOffsetMinutes(new Date(Date.UTC(year, 0, 15, 12, 0)), timeZone);
  const julOff = getOffsetMinutes(new Date(Date.UTC(year, 6, 15, 12, 0)), timeZone);
  if (janOff === julOff) {
    return {
      isDst: false,
      hasDst: false,
      nextTransitionDate: null,
      nextTransitionLabel: null,
      transitionWarning: null,
    };
  }

  const stdOff = Math.min(janOff, julOff);
  const curOff = getOffsetMinutes(date, timeZone);
  const hkOff = 480;
  const isDst = curOff > stdOff;

  // Scan forward up to 370 days to find next transition
  const dayMs = 86400000;
  let nextDate: Date | null = null;
  let nextOff = curOff;
  let daysToNext = -1;
  const baseMs = date.getTime();
  for (let d = 1; d <= 370; d++) {
    const probeMs = baseMs + d * dayMs;
    const probeOff = getOffsetMinutes(new Date(probeMs), timeZone);
    if (probeOff !== curOff) {
      nextDate = getTransitionExactDate(probeMs - dayMs, probeMs, timeZone);
      nextOff = probeOff;
      daysToNext = Math.ceil((nextDate.getTime() - baseMs) / dayMs);
      break;
    }
  }

  let nextTransitionDate: string | null = null;
  let nextTransitionLabel: string | null = null;
  let transitionWarning: string | null = null;

  if (nextDate) {
    const p = getPartsInTz(nextDate, timeZone);
    nextTransitionDate = `${p.d}/${p.m}`;
    nextTransitionLabel = `下次轉鐘：${nextTransitionDate}`;
    if (daysToNext >= 0 && daysToNext <= 7) {
      const season = nextOff > curOff ? '夏令' : '冬令';
      const fromText = formatShortDiff(curOff - hkOff);
      const toText = formatShortDiff(nextOff - hkOff);
      transitionWarning = `${daysToNext === 0 ? '今日' : `${daysToNext}日後`}(${nextTransitionDate})轉${season}：時差由${fromText}變${toText}`;
    }
  }

  // If no upcoming warning within 7 days, check past 7 days for recent transition
  if (!transitionWarning) {
    for (let d = 1; d <= 7; d++) {
      const probeMs = baseMs - d * dayMs;
      const probeOff = getOffsetMinutes(new Date(probeMs), timeZone);
      if (probeOff !== curOff) {
        const recentDate = getTransitionExactDate(probeMs, probeMs + dayMs, timeZone);
        const rp = getPartsInTz(recentDate, timeZone);
        const season = curOff > probeOff ? '夏令' : '冬令';
        const fromText = formatShortDiff(probeOff - hkOff);
        const toText = formatShortDiff(curOff - hkOff);
        transitionWarning = `${rp.d}/${rp.m}剛轉${season}：時差由${fromText}變${toText}`;
        break;
      }
    }
  }

  return {
    isDst,
    hasDst: true,
    nextTransitionDate,
    nextTransitionLabel,
    transitionWarning,
  };
}

export function getCallStatus(localHour: number): CallStatus {
  if (localHour >= 8 && localHour < 22) {
    return { level: 'ok', label: '適合打' };
  }
  if (localHour >= 0 && localHour < 6) {
    return { level: 'avoid', label: '對方凌晨，唔建議打' };
  }
  return { level: 'caution', label: '清晨/深夜，先問' };
}

/**
 * 將自訂「香港日期時間」字串(YYYY-MM-DDTHH:mm)轉為對應 UTC Date 物件
 * 香港全年UTC+8，無夏令時間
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
  const p = getPartsInTz(date, 'Asia/Hong_Kong');
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}T${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export function getWorldClockRows(
  referenceDate: Date,
  cities: WorldCity[] = DEFAULT_CITIES,
  use12h = false
): CityTimeRow[] {
  const hkParts = getPartsInTz(referenceDate, 'Asia/Hong_Kong');
  const hkSerial = Date.UTC(hkParts.y, hkParts.m - 1, hkParts.d);
  const hkOffset = 480;

  return cities.map((city) => {
    const cityParts = getPartsInTz(referenceDate, city.timeZone);
    const citySerial = Date.UTC(cityParts.y, cityParts.m - 1, cityParts.d);
    const diffDays = Math.round((citySerial - hkSerial) / 86400000);
    const dayShift: -1 | 0 | 1 = diffDays < 0 ? -1 : diffDays > 0 ? 1 : 0;
    const dayShiftLabel = dayShift === -1 ? '前一日' : dayShift === 1 ? '翌日' : '當日';

    const weekdayText = new Intl.DateTimeFormat('zh-HK', {
      timeZone: city.timeZone,
      weekday: 'short',
    }).format(referenceDate);

    const dateText = `${cityParts.d}/${cityParts.m}`;
    const offsetMinutes = getOffsetMinutes(referenceDate, city.timeZone);
    const diffFromHkMinutes = offsetMinutes - hkOffset;

    return {
      city,
      timeText: formatCityTime(referenceDate, city.timeZone, use12h),
      time24Text: formatCityTime(referenceDate, city.timeZone, false),
      localHour: cityParts.hour,
      dateText,
      weekdayText,
      dayShift,
      dayShiftLabel,
      offsetMinutes,
      diffFromHkMinutes,
      diffFromHkLabel: formatDiffFromHk(diffFromHkMinutes),
      offsetLabel: getTzOffsetLabel(referenceDate, city.timeZone),
      dst: getDstInfo(referenceDate, city.timeZone),
      callStatus: getCallStatus(cityParts.hour),
    };
  });
}

/**
 * 按相對香港時差、夏令狀態及下次轉鐘日期動態分組：
 * - 組內若有不同夏令狀態或不同轉鐘日期，自動分開兩組
 * - 香港所在組置頂，其餘按時差由快到慢排序
 */
export function groupWorldClockRows(rows: CityTimeRow[]): CityTimeGroup[] {
  const map = new Map<string, CityTimeGroup>();

  for (const row of rows) {
    const key = `${row.diffFromHkMinutes}|${row.dst.isDst ? '1' : '0'}|${row.dst.nextTransitionDate ?? ''}`;
    let grp = map.get(key);
    if (!grp) {
      grp = {
        key,
        hasPinned: Boolean(row.city.pinned),
        diffFromHkMinutes: row.diffFromHkMinutes,
        diffFromHkLabel: row.diffFromHkLabel,
        timeText: row.timeText,
        time24Text: row.time24Text,
        dateText: row.dateText,
        weekdayText: row.weekdayText,
        dayShift: row.dayShift,
        dayShiftLabel: row.dayShiftLabel,
        offsetLabel: row.offsetLabel,
        dst: row.dst,
        callStatus: row.callStatus,
        rows: [],
      };
      map.set(key, grp);
    } else if (row.city.pinned) {
      grp.hasPinned = true;
    }
    grp.rows.push(row);
  }

  // Keep pinned HK first inside its group
  for (const grp of map.values()) {
    grp.rows.sort((a, b) => (a.city.pinned ? -1 : b.city.pinned ? 1 : 0));
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.hasPinned !== b.hasPinned) return a.hasPinned ? -1 : 1;
    if (b.diffFromHkMinutes !== a.diffFromHkMinutes) return b.diffFromHkMinutes - a.diffFromHkMinutes;
    return (a.dst.isDst ? 1 : 0) - (b.dst.isDst ? 1 : 0);
  });
}

export function buildMeetingTimeline(referenceDate: Date, cities: WorldCity[]): MeetingSlot[] {
  const hkParts = getPartsInTz(referenceDate, 'Asia/Hong_Kong');
  const hkSerial = Date.UTC(hkParts.y, hkParts.m - 1, hkParts.d);
  const slots: MeetingSlot[] = [];

  for (let hkHour = 0; hkHour < 24; hkHour++) {
    const slotDate = new Date(Date.UTC(hkParts.y, hkParts.m - 1, hkParts.d, hkHour - 8, 0, 0));
    let overlapCount = 0;
    const cityHours = cities.map((city) => {
      const cp = getPartsInTz(slotDate, city.timeZone);
      const citySerial = Date.UTC(cp.y, cp.m - 1, cp.d);
      const diffDays = Math.round((citySerial - hkSerial) / 86400000);
      const dayShiftLabel: '前一日' | '當日' | '翌日' = diffDays < 0 ? '前一日' : diffDays > 0 ? '翌日' : '當日';
      const inWorkHours = cp.hour >= 9 && cp.hour < 18;
      if (inWorkHours) overlapCount++;
      return {
        cityId: city.id,
        cityName: city.name,
        localHour: cp.hour,
        timeText: `${String(cp.hour).padStart(2, '0')}:00`,
        dayShiftLabel,
        inWorkHours,
      };
    });

    slots.push({
      hkHour,
      hkDateText: `${hkParts.d}/${hkParts.m}`,
      cityHours,
      overlapCount,
      allOverlap: cities.length > 0 && overlapCount === cities.length,
    });
  }

  return slots;
}

export function calcFlightArrival(
  hkDepartIso: string,
  destCity: WorldCity,
  flightHours: number,
  use12h = false
): FlightArrivalResult {
  const departDate = parseHongKongDateTime(hkDepartIso);
  if (!departDate) {
    return {
      valid: false,
      error: '請選擇有效香港出發日期時間',
      departHkText: '—',
      departHkDate: '—',
      destCity,
      arriveLocalTime: '—',
      arriveLocalDate: '—',
      arriveLocalWeekday: '—',
      arriveHkTime: '—',
      arriveHkDate: '—',
      dayDiff: 0,
      dayDiffLabel: '—',
      durationLabel: '—',
    };
  }
  if (!Number.isFinite(flightHours) || flightHours <= 0 || flightHours > 48) {
    return {
      valid: false,
      error: '飛行時數必須介乎0.1至48小時',
      departHkText: '—',
      departHkDate: '—',
      destCity,
      arriveLocalTime: '—',
      arriveLocalDate: '—',
      arriveLocalWeekday: '—',
      arriveHkTime: '—',
      arriveHkDate: '—',
      dayDiff: 0,
      dayDiffLabel: '—',
      durationLabel: '—',
    };
  }

  const totalMins = Math.round(flightHours * 60);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const durationLabel = mins > 0 ? `${hrs}小時${mins}分鐘` : `${hrs}小時`;

  const arriveDate = new Date(departDate.getTime() + totalMins * 60000);
  const depHkParts = getPartsInTz(departDate, 'Asia/Hong_Kong');
  const arrHkParts = getPartsInTz(arriveDate, 'Asia/Hong_Kong');
  const arrDestParts = getPartsInTz(arriveDate, destCity.timeZone);

  const depSerial = Date.UTC(depHkParts.y, depHkParts.m - 1, depHkParts.d);
  const arrDestSerial = Date.UTC(arrDestParts.y, arrDestParts.m - 1, arrDestParts.d);
  const dayDiff = Math.round((arrDestSerial - depSerial) / 86400000);
  let dayDiffLabel = '當日';
  if (dayDiff === 1) dayDiffLabel = '翌日(+1日)';
  else if (dayDiff > 1) dayDiffLabel = `+${dayDiff}日`;
  else if (dayDiff === -1) dayDiffLabel = '前一日(-1日)';
  else if (dayDiff < -1) dayDiffLabel = `${dayDiff}日`;

  const arriveLocalWeekday = new Intl.DateTimeFormat('zh-HK', {
    timeZone: destCity.timeZone,
    weekday: 'short',
  }).format(arriveDate);

  return {
    valid: true,
    departHkText: formatCityTime(departDate, 'Asia/Hong_Kong', use12h),
    departHkDate: `${depHkParts.d}/${depHkParts.m}`,
    destCity,
    arriveLocalTime: formatCityTime(arriveDate, destCity.timeZone, use12h),
    arriveLocalDate: `${arrDestParts.d}/${arrDestParts.m}`,
    arriveLocalWeekday,
    arriveHkTime: formatCityTime(arriveDate, 'Asia/Hong_Kong', use12h),
    arriveHkDate: `${arrHkParts.d}/${arrHkParts.m}`,
    dayDiff,
    dayDiffLabel,
    durationLabel,
  };
}
