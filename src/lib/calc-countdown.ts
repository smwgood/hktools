export interface CountdownDiffResult {
  valid: boolean;
  diffDays: number; // 正數：未到；0：今日；負數：已過
  absDays: number;
  weeks: number;
  remainDays: number;
  hours: number;
  label: string;
}

export interface DateAddResult {
  valid: boolean;
  resultIso: string; // YYYY-MM-DD
  weekdayText: string;
}

function parseIsoUtc(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  // 驗證無效日期（例如非閏年 2027-02-29 會自動跳去 2027-03-01）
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

export function calcDateDiff(fromIso: string, toIso: string): CountdownDiffResult {
  const fromDt = parseIsoUtc(fromIso);
  const toDt = parseIsoUtc(toIso);
  if (!fromDt || !toDt) {
    return {
      valid: false,
      diffDays: 0,
      absDays: 0,
      weeks: 0,
      remainDays: 0,
      hours: 0,
      label: '請選擇有效日期',
    };
  }

  const diffDays = Math.round((toDt.getTime() - fromDt.getTime()) / 86400000);
  const absDays = Math.abs(diffDays);
  const weeks = Math.floor(absDays / 7);
  const remainDays = absDays % 7;
  const hours = absDays * 24;

  let label = '就係今日！';
  if (diffDays > 0) {
    label = `仲有 ${absDays} 日`;
  } else if (diffDays < 0) {
    label = `已過 ${absDays} 日`;
  }

  return {
    valid: true,
    diffDays,
    absDays,
    weeks,
    remainDays,
    hours,
    label,
  };
}

export function calcAddDays(baseIso: string, daysDelta: number): DateAddResult {
  const baseDt = parseIsoUtc(baseIso);
  if (!baseDt || !Number.isFinite(daysDelta)) {
    return {
      valid: false,
      resultIso: '',
      weekdayText: '',
    };
  }

  const delta = Math.trunc(daysDelta);
  const target = new Date(baseDt.getTime());
  target.setUTCDate(target.getUTCDate() + delta);

  const weekdayText = new Intl.DateTimeFormat('zh-HK', {
    timeZone: 'UTC',
    weekday: 'long',
  }).format(target);

  return {
    valid: true,
    resultIso: toIsoUtc(target),
    weekdayText,
  };
}
