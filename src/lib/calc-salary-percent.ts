export type SalaryMode = 'compare' | 'percent';

export interface SalaryInput {
  mode: SalaryMode;
  oldMonthly: number | null;
  newMonthly?: number | null;
  changePct?: number | null;
  doublePayMonths?: number;
  oldBonus?: number;
  newBonus?: number;
}

export interface SalaryResult {
  valid: boolean;
  error?: string;
  oldMonthly: number;
  newMonthly: number;
  diffMonthly: number;
  changePct: number;
  oldBaseAnnual: number;
  newBaseAnnual: number;
  baseAnnualDiff: number;
  doublePayMonths: number;
  oldBonus: number;
  newBonus: number;
  oldDoublePayAmount: number;
  newDoublePayAmount: number;
  doublePayMonthlyAvg: number;
  newBonusMonthlyAvg: number;
  oldTotalAnnual: number;
  newTotalAnnual: number;
  totalAnnualDiff: number;
  oldTotalMonthlyAvg: number;
  newTotalMonthlyAvg: number;
  totalMonthlyAvgDiff: number;
  totalChangePct: number;
  hasExtras: boolean;
}

export const SALARY_PRESETS = {
  raise: { label: '加薪例子(+5%)', oldMonthly: 20000, newMonthly: 21000, changePct: 5 },
  jobhop: { label: '轉工例子(+20%)', oldMonthly: 22000, newMonthly: 26400, changePct: 20 },
  cut: { label: '減薪例子(-10%)', oldMonthly: 25000, newMonthly: 22500, changePct: -10 },
} as const;

export function formatSalaryPercent(pct: number, withSign = true): string {
  if (!Number.isFinite(pct)) return '—';
  const rounded = Math.round(pct * 100) / 100;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  const abs = Math.abs(normalized);
  const body = Number.isInteger(abs)
    ? String(abs)
    : abs.toFixed(2).replace(/\.?0+$/, '');
  if (!withSign) return `${body}%`;
  if (normalized > 0) return `+${body}%`;
  if (normalized < 0) return `-${body}%`;
  return '0%';
}

function emptyInvalid(error: string): SalaryResult {
  return {
    valid: false,
    error,
    oldMonthly: 0,
    newMonthly: 0,
    diffMonthly: 0,
    changePct: 0,
    oldBaseAnnual: 0,
    newBaseAnnual: 0,
    baseAnnualDiff: 0,
    doublePayMonths: 0,
    oldBonus: 0,
    newBonus: 0,
    oldDoublePayAmount: 0,
    newDoublePayAmount: 0,
    doublePayMonthlyAvg: 0,
    newBonusMonthlyAvg: 0,
    oldTotalAnnual: 0,
    newTotalAnnual: 0,
    totalAnnualDiff: 0,
    oldTotalMonthlyAvg: 0,
    newTotalMonthlyAvg: 0,
    totalMonthlyAvgDiff: 0,
    totalChangePct: 0,
    hasExtras: false,
  };
}

export function calcSalaryPercent(input: SalaryInput): SalaryResult {
  const oldM = input.oldMonthly;
  if (oldM === null || !Number.isFinite(oldM) || oldM <= 0) {
    return emptyInvalid('請輸入大於0嘅舊月薪金額。');
  }

  let newM = 0;
  let pct = 0;

  if (input.mode === 'compare') {
    const nm = input.newMonthly;
    if (nm === null || nm === undefined || !Number.isFinite(nm) || nm < 0) {
      return emptyInvalid('請輸入有效嘅新月薪金額(唔可以係負數)。');
    }
    newM = Math.round(nm * 100) / 100;
    pct = ((newM - oldM) / oldM) * 100;
  } else {
    const p = input.changePct;
    if (p === null || p === undefined || !Number.isFinite(p)) {
      return emptyInvalid('請輸入有效嘅加減百分比。');
    }
    if (p < -100) {
      return emptyInvalid('減薪百分比唔可以低於-100%。');
    }
    pct = p;
    newM = Math.round(oldM * (1 + p / 100) * 100) / 100;
  }

  const doublePayMonths =
    Number.isFinite(input.doublePayMonths) && (input.doublePayMonths ?? 0) > 0
      ? Math.min(12, Math.max(0, input.doublePayMonths!))
      : 0;
  const oldBonus =
    Number.isFinite(input.oldBonus) && (input.oldBonus ?? 0) > 0 ? input.oldBonus! : 0;
  const newBonus =
    Number.isFinite(input.newBonus) && (input.newBonus ?? 0) > 0 ? input.newBonus! : 0;

  const diffMonthly = Math.round((newM - oldM) * 100) / 100;
  const oldBaseAnnual = Math.round(oldM * 12 * 100) / 100;
  const newBaseAnnual = Math.round(newM * 12 * 100) / 100;
  const baseAnnualDiff = Math.round((newBaseAnnual - oldBaseAnnual) * 100) / 100;

  const oldDoublePayAmount = Math.round(oldM * doublePayMonths * 100) / 100;
  const newDoublePayAmount = Math.round(newM * doublePayMonths * 100) / 100;

  const oldTotalAnnual = Math.round((oldBaseAnnual + oldDoublePayAmount + oldBonus) * 100) / 100;
  const newTotalAnnual = Math.round((newBaseAnnual + newDoublePayAmount + newBonus) * 100) / 100;
  const totalAnnualDiff = Math.round((newTotalAnnual - oldTotalAnnual) * 100) / 100;

  const doublePayMonthlyAvg = Math.round((newDoublePayAmount / 12) * 100) / 100;
  const newBonusMonthlyAvg = Math.round((newBonus / 12) * 100) / 100;

  const oldTotalMonthlyAvg = Math.round((oldTotalAnnual / 12) * 100) / 100;
  const newTotalMonthlyAvg = Math.round((newTotalAnnual / 12) * 100) / 100;
  const totalMonthlyAvgDiff = Math.round((newTotalMonthlyAvg - oldTotalMonthlyAvg) * 100) / 100;
  const totalChangePct = oldTotalAnnual > 0 ? ((newTotalAnnual - oldTotalAnnual) / oldTotalAnnual) * 100 : 0;

  const hasExtras = doublePayMonths > 0 || oldBonus > 0 || newBonus > 0;

  return {
    valid: true,
    oldMonthly: oldM,
    newMonthly: newM,
    diffMonthly,
    changePct: pct,
    oldBaseAnnual,
    newBaseAnnual,
    baseAnnualDiff,
    doublePayMonths,
    oldBonus,
    newBonus,
    oldDoublePayAmount,
    newDoublePayAmount,
    doublePayMonthlyAvg,
    newBonusMonthlyAvg,
    oldTotalAnnual,
    newTotalAnnual,
    totalAnnualDiff,
    oldTotalMonthlyAvg,
    newTotalMonthlyAvg,
    totalMonthlyAvgDiff,
    totalChangePct,
    hasExtras,
  };
}
