export function formatUkDateFromDate(d: Date): string {
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
}

export function parseIsoDateUtc(iso: string): Date | null {
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const day = Number(m[3]);
  if (!y || mo < 1 || mo > 12 || day < 1 || day > 31) return null;
  return new Date(Date.UTC(y, mo - 1, day));
}

export interface PaoResult {
  valid: boolean;
  openDateUk: string;
  expiryDateUk: string;
  paoMonths: number;
  daysRemaining: number | null;
  isExpired: boolean;
}

/**
 * 開封日期 + PAO 月數計算到期日(月底自動夾齊，避免1月31日加1個月跳到3月)
 */
export function calcPaoExpiry(
  openDateIso: string,
  paoMonths: number,
  todayIso?: string,
): PaoResult {
  const open = parseIsoDateUtc(openDateIso);
  const months =
    typeof paoMonths === 'number' && Number.isFinite(paoMonths) && paoMonths >= 1
      ? Math.floor(paoMonths)
      : 0;
  if (!open || months <= 0) {
    return {
      valid: false,
      openDateUk: '',
      expiryDateUk: '',
      paoMonths: months,
      daysRemaining: null,
      isExpired: false,
    };
  }

  const targetMonthIndex = open.getUTCMonth() + months;
  const targetYear = open.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(open.getUTCDate(), daysInTargetMonth);
  const expiry = new Date(Date.UTC(targetYear, targetMonth, clampedDay));

  let daysRemaining: number | null = null;
  let isExpired = false;
  const today = todayIso ? parseIsoDateUtc(todayIso) : null;
  if (today) {
    daysRemaining = Math.round((expiry.getTime() - today.getTime()) / 86400000);
    isExpired = daysRemaining < 0;
  }

  return {
    valid: true,
    openDateUk: formatUkDateFromDate(open),
    expiryDateUk: formatUkDateFromDate(expiry),
    paoMonths: months,
    daysRemaining,
    isExpired,
  };
}

export interface CostCompareResult {
  valid: boolean;
  aPerMl: number;
  bPerMl: number;
  aPer30Ml: number;
  bPer30Ml: number;
  cheaper: 'A' | 'B' | 'same';
  diffPercent: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function calcCostPerMlCompare(
  priceA: number,
  mlA: number,
  priceB: number,
  mlB: number,
): CostCompareResult {
  if (
    !Number.isFinite(priceA) ||
    !Number.isFinite(mlA) ||
    !Number.isFinite(priceB) ||
    !Number.isFinite(mlB) ||
    priceA <= 0 ||
    mlA <= 0 ||
    priceB <= 0 ||
    mlB <= 0
  ) {
    return {
      valid: false,
      aPerMl: 0,
      bPerMl: 0,
      aPer30Ml: 0,
      bPer30Ml: 0,
      cheaper: 'same',
      diffPercent: 0,
    };
  }

  const aPerMlRaw = priceA / mlA;
  const bPerMlRaw = priceB / mlB;
  const cheaper: 'A' | 'B' | 'same' =
    Math.abs(aPerMlRaw - bPerMlRaw) < 0.0001
      ? 'same'
      : aPerMlRaw < bPerMlRaw
        ? 'A'
        : 'B';
  const hi = Math.max(aPerMlRaw, bPerMlRaw);
  const lo = Math.min(aPerMlRaw, bPerMlRaw);
  const diffPercent = hi > 0 ? round2(((hi - lo) / hi) * 100) : 0;

  return {
    valid: true,
    aPerMl: round3(aPerMlRaw),
    bPerMl: round3(bPerMlRaw),
    aPer30Ml: round2(aPerMlRaw * 30),
    bPer30Ml: round2(bPerMlRaw * 30),
    cheaper,
    diffPercent,
  };
}

export interface UsageResult {
  valid: boolean;
  daysLast: number;
  approxMonths: number;
  restockDateUk: string | null;
}

export function calcUsageDays(
  volumeMl: number,
  dailyMl: number,
  openDateIso?: string,
): UsageResult {
  if (
    !Number.isFinite(volumeMl) ||
    !Number.isFinite(dailyMl) ||
    volumeMl <= 0 ||
    dailyMl <= 0
  ) {
    return { valid: false, daysLast: 0, approxMonths: 0, restockDateUk: null };
  }
  const daysLast = Math.floor(volumeMl / dailyMl);
  const approxMonths = round2(daysLast / 30);
  let restockDateUk: string | null = null;
  if (openDateIso) {
    const start = parseIsoDateUtc(openDateIso);
    if (start) {
      const restock = new Date(start.getTime() + daysLast * 86400000);
      restockDateUk = formatUkDateFromDate(restock);
    }
  }
  return { valid: true, daysLast, approxMonths, restockDateUk };
}
