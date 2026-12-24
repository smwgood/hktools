export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  weekday: string;
}

export interface NextHolidayInfo {
  holiday: PublicHoliday;
  daysUntil: number;
}

export interface LeaveStrategy {
  id: string;
  title: string;
  leaveDays: number;
  totalDaysOff: number;
  leaveDates: string[]; // 請假日期（MM/DD）
  periodLabel: string; // 連假期間（MM/DD - MM/DD）
  ratio: number; // 倍率：totalDaysOff / max(1, leaveDays)
  holidayNames: string[];
}

function parseUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatMd(date: Date): string {
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${m}/${d}`;
}

function formatIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 計算距離下一個公眾假期（紅日）仲有幾多日
 */
export function findNextHoliday(
  holidays: PublicHoliday[],
  todayIso: string
): NextHolidayInfo | null {
  const today = parseUtcDate(todayIso);
  const sorted = [...holidays].sort((a, b) => a.date.localeCompare(b.date));

  for (const holiday of sorted) {
    const hDate = parseUtcDate(holiday.date);
    const diffMs = hDate.getTime() - today.getTime();
    const daysUntil = Math.round(diffMs / 86400000);
    if (daysUntil >= 0) {
      return { holiday, daysUntil };
    }
  }
  return null;
}

/**
 * 根據「五天工作週（週六、日放假）」＋ 紅日清單，自動搵出全年性價比高嘅請假連假攻略
 * （支援 0 日免請假 3+ 日連假，以及請 1–4 日年假接連假）
 */
export function buildLeaveStrategies(
  holidays: PublicHoliday[],
  maxLeaveDays = 4
): LeaveStrategy[] {
  if (holidays.length === 0) return [];

  const holidayMap = new Map<string, string>();
  holidays.forEach((h) => holidayMap.set(h.date, h.name));

  const sortedDates = holidays.map((h) => h.date).sort();
  const start = addDays(parseUtcDate(sortedDates[0]), -3);
  const end = addDays(parseUtcDate(sortedDates[sortedDates.length - 1]), 5);

  const days: { date: Date; iso: string; isOff: boolean; holidayName?: string }[] = [];
  for (let cur = start; cur <= end; cur = addDays(cur, 1)) {
    const iso = formatIso(cur);
    const dow = cur.getUTCDay(); // 0=Sun, 6=Sat
    const holidayName = holidayMap.get(iso);
    const isOff = dow === 0 || dow === 6 || Boolean(holidayName);
    days.push({ date: cur, iso, isOff, holidayName });
  }

  // 把相鄰「工作日」串成最多 maxLeaveDays 日嘅橋樑，再睇加上前後紅日/週末總共有幾多日連假
  const results: LeaveStrategy[] = [];
  const seenKey = new Set<string>();

  for (let i = 0; i < days.length; i++) {
    if (!days[i].holidayName) continue;

    // 1. 先搵直接連假（0 日請假）
    let l = i;
    while (l > 0 && days[l - 1].isOff) l--;
    let r = i;
    while (r < days.length - 1 && days[r + 1].isOff) r++;

    const baseTotal = r - l + 1;
    if (baseTotal >= 3) {
      const names = Array.from(
        new Set(days.slice(l, r + 1).map((d) => d.holidayName).filter(Boolean) as string[])
      );
      const key = `0:${days[l].iso}:${days[r].iso}`;
      if (!seenKey.has(key)) {
        seenKey.add(key);
        results.push({
          id: key,
          title: `${names[0]}（唔請假）`,
          leaveDays: 0,
          totalDaysOff: baseTotal,
          leaveDates: [],
          periodLabel: `${formatMd(days[l].date)} - ${formatMd(days[r].date)}`,
          ratio: baseTotal,
          holidayNames: names,
        });
      }
    }

    // 2. 向左、向右或者跨過兩個紅日窗口試請 1..maxLeaveDays 日年假
    for (let leftIdx = l; leftIdx >= 0; leftIdx--) {
      if (days[leftIdx].isOff) continue;
      // 試由 leftIdx 開始向右請 1..maxLeaveDays 個工作日
      for (let take = 1; take <= maxLeaveDays; take++) {
        let workCount = 0;
        let idx = leftIdx;
        const leaveList: string[] = [];
        while (idx < days.length && workCount < take) {
          if (!days[idx].isOff) {
            workCount++;
            leaveList.push(formatMd(days[idx].date));
          }
          idx++;
        }
        if (workCount < take) break;

        // 擴展連假頭尾
        let spanL = leftIdx;
        while (spanL > 0 && days[spanL - 1].isOff) spanL--;
        let spanR = idx - 1;
        while (spanR < days.length - 1 && days[spanR + 1].isOff) spanR++;

        const spanDays = spanR - spanL + 1;
        const names = Array.from(
          new Set(days.slice(spanL, spanR + 1).map((d) => d.holidayName).filter(Boolean) as string[])
        );

        // 只保留有包含公眾假期、且總連假 >= 4 日、而且比唔請假至少多出 2 日嘅有效攻略
        if (names.length === 0 || spanDays < 4 || spanDays - take < 3) continue;

        const key = `${take}:${days[spanL].iso}:${days[spanR].iso}`;
        if (seenKey.has(key)) continue;
        seenKey.add(key);

        results.push({
          id: key,
          title: names.join(' ＋ '),
          leaveDays: take,
          totalDaysOff: spanDays,
          leaveDates: leaveList,
          periodLabel: `${formatMd(days[spanL].date)} - ${formatMd(days[spanR].date)}`,
          ratio: Math.round((spanDays / take) * 100) / 100,
          holidayNames: names,
        });
      }
      // 唔好走太遠離開原本紅日區間
      if (l - leftIdx > maxLeaveDays + 2) break;
    }

    // 亦嘗試由 r+1 向右請假
    for (let take = 1; take <= maxLeaveDays; take++) {
      let workCount = 0;
      let idx = r + 1;
      const leaveList: string[] = [];
      while (idx < days.length && workCount < take) {
        if (!days[idx].isOff) {
          workCount++;
          leaveList.push(formatMd(days[idx].date));
        }
        idx++;
      }
      if (workCount < take) break;
      let spanR = idx - 1;
      while (spanR < days.length - 1 && days[spanR + 1].isOff) spanR++;
      const spanL = l;
      const spanDays = spanR - spanL + 1;
      const names = Array.from(
        new Set(days.slice(spanL, spanR + 1).map((d) => d.holidayName).filter(Boolean) as string[])
      );
      if (names.length === 0 || spanDays < 4 || spanDays - take < 3) continue;

      const key = `${take}:${days[spanL].iso}:${days[spanR].iso}`;
      if (seenKey.has(key)) continue;
      seenKey.add(key);

      results.push({
        id: key,
        title: names.join(' ＋ '),
        leaveDays: take,
        totalDaysOff: spanDays,
        leaveDates: leaveList,
        periodLabel: `${formatMd(days[spanL].date)} - ${formatMd(days[spanR].date)}`,
        ratio: Math.round((spanDays / take) * 100) / 100,
        holidayNames: names,
      });
    }
  }

  // 排序：按時序優先，同一組假期只保留最抵／最明確嘅幾個方案
  const bestByPeriod = new Map<string, LeaveStrategy>();
  for (const item of results) {
    const groupKey = `${item.leaveDays}:${item.periodLabel}`;
    if (!bestByPeriod.has(groupKey)) {
      bestByPeriod.set(groupKey, item);
    }
  }

  return Array.from(bestByPeriod.values()).sort((a, b) => {
    const dateCmp = a.periodLabel.localeCompare(b.periodLabel);
    if (dateCmp !== 0) return dateCmp;
    return a.leaveDays - b.leaveDays;
  });
}
