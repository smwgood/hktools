export interface PaoItem {
  id: string;
  name: string;
  openedDate: string; // YYYY-MM-DD
  paoMonths: number; // PAO月數(3/6/9/12/18/24/36或自訂)
}

export type PaoState = 'ok' | 'soon' | 'expired';

export interface PaoCalcResult {
  valid: boolean;
  expiryIso: string;
  daysElapsed: number;
  daysRemaining: number; // 負數代表已過期幾多日
  state: PaoState;
  statusLabel: string;
}

export const PAO_PRESETS = [3, 6, 9, 12, 18, 24, 36] as const;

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

function addMonthsClamped(dt: Date, months: number): Date {
  const y = dt.getUTCFullYear();
  const m = dt.getUTCMonth();
  const d = dt.getUTCDate();
  const totalMonths = y * 12 + m + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  // 確保如2024-02-29加12個月會安全夾落2025-02-28而唔係跳去3月1日
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(d, lastDay)));
}

export function calcPaoExpiry(
  openedDate: string,
  paoMonths: number,
  todayIso: string
): PaoCalcResult {
  const openDt = parseIsoUtc(openedDate);
  const todayDt = parseIsoUtc(todayIso);
  const months = Number.isFinite(paoMonths) && paoMonths > 0 ? Math.floor(paoMonths) : 0;

  if (!openDt || !todayDt || months <= 0) {
    return {
      valid: false,
      expiryIso: '',
      daysElapsed: 0,
      daysRemaining: 0,
      state: 'ok',
      statusLabel: '請填妥開封日期及有效月數',
    };
  }

  const expiryDt = addMonthsClamped(openDt, months);
  const daysElapsed = Math.round((todayDt.getTime() - openDt.getTime()) / 86400000);
  const daysRemaining = Math.round((expiryDt.getTime() - todayDt.getTime()) / 86400000);

  let state: PaoState = 'ok';
  let statusLabel = `正常(剩${daysRemaining}日)`;
  if (daysRemaining < 0) {
    state = 'expired';
    statusLabel = `已過期${Math.abs(daysRemaining)}日`;
  } else if (daysRemaining <= 30) {
    state = 'soon';
    statusLabel = daysRemaining === 0 ? '今日到期' : `快到期(剩${daysRemaining}日)`;
  }

  return {
    valid: true,
    expiryIso: toIsoUtc(expiryDt),
    daysElapsed,
    daysRemaining,
    state,
    statusLabel,
  };
}
