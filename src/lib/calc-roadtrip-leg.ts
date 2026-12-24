export interface RoadtripStop {
  id: string;
  name: string;
  stayMinutes: number; // 預計停留分鐘
  driveToNextMinutes: number; // 去下一站車程分鐘
}

export interface ScheduledStop {
  id: string;
  name: string;
  arriveTime: string;
  arriveNextDay: boolean;
  departTime: string;
  departNextDay: boolean;
  stayMinutes: number;
  driveToNextMinutes: number;
}

export interface RoadtripScheduleResult {
  valid: boolean;
  stops: ScheduledStop[];
  endTime: string;
  endNextDay: boolean;
  totalMinutes: number;
}

export const DEFAULT_ROADTRIP_STOPS: RoadtripStop[] = [
  { id: '1', name: '酒店出發', stayMinutes: 0, driveToNextMinutes: 45 },
  { id: '2', name: '景點A/海邊', stayMinutes: 90, driveToNextMinutes: 30 },
  { id: '3', name: '午餐地點', stayMinutes: 75, driveToNextMinutes: 40 },
  { id: '4', name: '展望台/手信店', stayMinutes: 60, driveToNextMinutes: 0 },
];

function parseHhMm(timeStr: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((timeStr || '').trim());
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function formatMinutes(totalMinutes: number): { text: string; dayShift: number } {
  const dayShift = Math.floor(totalMinutes / 1440);
  const minsInDay = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(minsInDay / 60)).padStart(2, '0');
  const mm = String(minsInDay % 60).padStart(2, '0');
  return { text: `${hh}:${mm}`, dayShift };
}

function nonNegInt(v: number): number {
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

export function calcRoadtripSchedule(
  startTimeStr: string,
  stops: RoadtripStop[]
): RoadtripScheduleResult {
  const startMin = parseHhMm(startTimeStr);
  if (startMin === null || !stops || stops.length === 0) {
    return {
      valid: false,
      stops: [],
      endTime: '--:--',
      endNextDay: false,
      totalMinutes: 0,
    };
  }

  let cursor = startMin;
  const scheduled: ScheduledStop[] = [];

  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    const stay = nonNegInt(s.stayMinutes);
    const drive = i < stops.length - 1 ? nonNegInt(s.driveToNextMinutes) : 0;

    const arr = formatMinutes(cursor);
    const dep = formatMinutes(cursor + stay);

    scheduled.push({
      id: s.id,
      name: s.name || `站點${i + 1}`,
      arriveTime: arr.text,
      arriveNextDay: arr.dayShift > 0,
      departTime: dep.text,
      departNextDay: dep.dayShift > 0,
      stayMinutes: stay,
      driveToNextMinutes: drive,
    });

    cursor += stay + drive;
  }

  const endFmt = formatMinutes(cursor);
  return {
    valid: true,
    stops: scheduled,
    endTime: endFmt.text,
    endNextDay: endFmt.dayShift > 0,
    totalMinutes: cursor - startMin,
  };
}

export function buildRoadtripText(
  startTime: string,
  res: RoadtripScheduleResult
): string {
  const lines = [`【一日遊行程時間表(出發${startTime})】`];
  res.stops.forEach((s, idx) => {
    const arrPrefix = s.arriveNextDay ? '翌日' : '';
    const depPrefix = s.departNextDay ? '翌日' : '';
    if (s.stayMinutes > 0) {
      lines.push(`${idx + 1}.${s.name}:${arrPrefix}${s.arriveTime}-${depPrefix}${s.departTime}(停${s.stayMinutes}分鐘)`);
    } else {
      lines.push(`${idx + 1}.${s.name}:${arrPrefix}${s.arriveTime}`);
    }
    if (s.driveToNextMinutes > 0) {
      lines.push(`   ↓車程${s.driveToNextMinutes}分鐘`);
    }
  });
  return lines.join('\n');
}
