export interface WorkdayDiffResult {
  valid: boolean;
  error?: string;
  totalDays: number;
  weekendDays: number;
  workDays: number;
}

export interface AddWorkdaysResult {
  valid: boolean;
  error?: string;
  resultIso: string;
  weekdayText: string;
}

function parseIsoUtc(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt;
}

function toIsoUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 計算兩個日期之間總日數、星期六日數與純工作日(週一至週五)
 */
export function calcWorkdayDiff(
  startIso: string,
  endIso: string,
  inclusive: boolean
): WorkdayDiffResult {
  const s = parseIsoUtc(startIso);
  const e = parseIsoUtc(endIso);
  if (!s || !e) {
    return { valid: false, error: '請選擇有效日期', totalDays: 0, weekendDays: 0, workDays: 0 };
  }
  if (e.getTime() < s.getTime()) {
    return {
      valid: false,
      error: '結束日期唔可以早過開始日期',
      totalDays: 0,
      weekendDays: 0,
      workDays: 0,
    };
  }

  let totalDays = 0;
  let weekendDays = 0;
  let workDays = 0;

  const startMs = inclusive ? s.getTime() : s.getTime() + 86400000;
  const endMs = e.getTime();

  for (let ms = startMs; ms <= endMs; ms += 86400000) {
    const dt = new Date(ms);
    const dow = dt.getUTCDay(); // 0=Sun, 6=Sat
    totalDays++;
    if (dow === 0 || dow === 6) {
      weekendDays++;
    } else {
      workDays++;
    }
  }

  return {
    valid: true,
    totalDays,
    weekendDays,
    workDays,
  };
}

/**
 * 由指定日期起計N個工作日(週一至週五)後係邊日
 */
export function calcAddWorkdays(startIso: string, workdaysToAdd: number): AddWorkdaysResult {
  const s = parseIsoUtc(startIso);
  if (!s || !Number.isFinite(workdaysToAdd)) {
    return { valid: false, error: '請輸入有效日期及工作日數', resultIso: '', weekdayText: '' };
  }

  const target = Math.trunc(workdaysToAdd);
  if (target === 0) {
    return {
      valid: true,
      resultIso: toIsoUtc(s),
      weekdayText: new Intl.DateTimeFormat('zh-HK', { timeZone: 'UTC', weekday: 'long' }).format(s),
    };
  }

  const step = target > 0 ? 1 : -1;
  let remaining = Math.abs(target);
  const cur = new Date(s.getTime());

  while (remaining > 0) {
    cur.setUTCDate(cur.getUTCDate() + step);
    const dow = cur.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      remaining--;
    }
  }

  return {
    valid: true,
    resultIso: toIsoUtc(cur),
    weekdayText: new Intl.DateTimeFormat('zh-HK', { timeZone: 'UTC', weekday: 'long' }).format(cur),
  };
}
