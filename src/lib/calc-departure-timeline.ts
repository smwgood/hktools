export interface PrepStep {
  id: string;
  title: string;
  minutesBefore: number;
}

export interface TimelineStep {
  id: string;
  title: string;
  minutesBefore: number;
  timeStr: string;
  prevDay: boolean;
  dayDiff: number;
}

export interface DepartureTimelineResult {
  valid: boolean;
  targetTime: string;
  steps: TimelineStep[];
  earliestTime: string;
  earliestPrevDay: boolean;
  totalLeadMinutes: number;
}

export const DEFAULT_PREP_STEPS: PrepStep[] = [
  { id: 'd1', title: '鎖門、拎鎖匙銀包電話', minutesBefore: 5 },
  { id: 'd2', title: '換衫同執好隨身袋', minutesBefore: 20 },
  { id: 'd3', title: '食早餐與刷牙', minutesBefore: 45 },
  { id: 'd4', title: '起身沖涼清醒', minutesBefore: 70 },
];

function parseHHMM(timeStr: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatOffsetTime(totalMin: number): { timeStr: string; dayDiff: number } {
  const dayDiff = Math.floor(totalMin / 1440);
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return {
    timeStr: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    dayDiff,
  };
}

export function calcDepartureTimeline(
  targetTimeStr: string,
  steps: PrepStep[]
): DepartureTimelineResult {
  const targetMin = parseHHMM(targetTimeStr);
  if (targetMin === null || steps.length === 0) {
    return {
      valid: false,
      targetTime: targetMin === null ? '--:--' : formatOffsetTime(targetMin).timeStr,
      steps: [],
      earliestTime: '--:--',
      earliestPrevDay: false,
      totalLeadMinutes: 0,
    };
  }

  const normalized = steps.map((s) => ({
    ...s,
    minutesBefore: Number.isFinite(s.minutesBefore) && s.minutesBefore > 0 ? Math.round(s.minutesBefore) : 0,
  }));

  // Sort chronologically: largest minutesBefore first (earliest time first)
  normalized.sort((a, b) => b.minutesBefore - a.minutesBefore);

  const timelineSteps: TimelineStep[] = normalized.map((s) => {
    const absMin = targetMin - s.minutesBefore;
    const fmt = formatOffsetTime(absMin);
    return {
      id: s.id,
      title: s.title,
      minutesBefore: s.minutesBefore,
      timeStr: fmt.timeStr,
      dayDiff: fmt.dayDiff,
      prevDay: fmt.dayDiff < 0,
    };
  });

  const earliest = timelineSteps[0];
  return {
    valid: true,
    targetTime: formatOffsetTime(targetMin).timeStr,
    steps: timelineSteps,
    earliestTime: earliest.timeStr,
    earliestPrevDay: earliest.prevDay,
    totalLeadMinutes: earliest.minutesBefore,
  };
}

export function buildDepartureText(label: string, result: DepartureTimelineResult): string {
  if (!result.valid) return '';
  const heading = label.trim() ? `【${label.trim()}】出門倒推時間軸` : '【出門倒推時間軸】';
  const lines = result.steps.map((s) => {
    const p = s.prevDay ? '前一日' : '';
    const title = s.title.trim() || '準備步驟';
    return `${p}${s.timeStr}｜${title}(出門前${s.minutesBefore}分鐘)`;
  });
  lines.push(`${result.targetTime}｜最遲出門/出發`);
  return [heading, ...lines].join('\n');
}
