export interface AgendaItem {
  id: string;
  title: string;
  minutes: number;
}

export interface ScheduledAgendaItem extends AgendaItem {
  startTime: string;
  endTime: string;
  startNextDay: boolean;
  endNextDay: boolean;
}

export interface AgendaScheduleResult {
  valid: boolean;
  items: ScheduledAgendaItem[];
  totalMinutes: number;
  endTime: string;
  endNextDay: boolean;
  targetTotalMinutes: number;
  diffMinutes: number;
  status: 'under' | 'exact' | 'over' | 'none';
}

export const DEFAULT_AGENDA_ITEMS: AgendaItem[] = [
  { id: 'a1', title: '開場與進度回顧', minutes: 10 },
  { id: 'a2', title: '重點項目討論', minutes: 25 },
  { id: 'a3', title: '方案決定與分工', minutes: 15 },
  { id: 'a4', title: 'Q&A及總結', minutes: 10 },
];

function parseHHMM(timeStr: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutes(totalMin: number): { time: string; nextDay: boolean } {
  const nextDay = totalMin >= 1440;
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return {
    time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    nextDay,
  };
}

export function calcMeetingAgenda(
  startTimeStr: string,
  items: AgendaItem[],
  targetTotalMinutes = 60
): AgendaScheduleResult {
  const startBase = parseHHMM(startTimeStr);
  const safeTarget = Number.isFinite(targetTotalMinutes) && targetTotalMinutes > 0 ? Math.round(targetTotalMinutes) : 0;

  if (startBase === null || items.length === 0) {
    return {
      valid: false,
      items: [],
      totalMinutes: 0,
      endTime: '--:--',
      endNextDay: false,
      targetTotalMinutes: safeTarget,
      diffMinutes: safeTarget,
      status: 'none',
    };
  }

  let cursor = startBase;
  let totalMinutes = 0;
  const scheduled: ScheduledAgendaItem[] = [];

  for (const item of items) {
    const mins = Number.isFinite(item.minutes) && item.minutes > 0 ? Math.round(item.minutes) : 0;
    const s = formatMinutes(cursor);
    const e = formatMinutes(cursor + mins);
    scheduled.push({
      ...item,
      minutes: mins,
      startTime: s.time,
      endTime: e.time,
      startNextDay: s.nextDay,
      endNextDay: e.nextDay,
    });
    cursor += mins;
    totalMinutes += mins;
  }

  const end = formatMinutes(cursor);
  const diffMinutes = safeTarget > 0 ? safeTarget - totalMinutes : 0;
  const status: AgendaScheduleResult['status'] =
    safeTarget <= 0 ? 'none' : diffMinutes > 0 ? 'under' : diffMinutes === 0 ? 'exact' : 'over';

  return {
    valid: true,
    items: scheduled,
    totalMinutes,
    endTime: end.time,
    endNextDay: end.nextDay,
    targetTotalMinutes: safeTarget,
    diffMinutes,
    status,
  };
}

export function buildAgendaText(meetingTitle: string, startTime: string, result: AgendaScheduleResult): string {
  if (!result.valid) return '';
  const heading = meetingTitle.trim() ? `【${meetingTitle.trim()}】會議議程` : '【會議議程】';
  const lines = result.items.map((item, idx) => {
    const sPrefix = item.startNextDay ? '翌日' : '';
    const ePrefix = item.endNextDay ? '翌日' : '';
    const name = item.title.trim() || `項目${idx + 1}`;
    return `${sPrefix}${item.startTime}-${ePrefix}${item.endTime}｜${name}(${item.minutes}分鐘)`;
  });
  const endPrefix = result.endNextDay ? '翌日' : '';
  const footer = `總時長：${result.totalMinutes}分鐘(${startTime}-${endPrefix}${result.endTime})`;
  return [heading, ...lines, footer].join('\n');
}
