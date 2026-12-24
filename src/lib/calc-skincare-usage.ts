export interface SkincareUsageInput {
  totalVolume: number; // 總容量(ml/g)
  totalPrice: number; // 產品總價(HKD，可選)
  amountPerUse: number; // 每次用量(ml/g)
  usesPerDay: number; // 每日使用次數
  startDateIso: string; // 今日或開始日期(YYYY-MM-DD)
}

export interface SkincareUsageResult {
  valid: boolean;
  daysAvailable: number; // 向下取整實際完整可用天數
  weeksApprox: number;
  monthsApprox: number;
  restockDateIso: string;
  costPerUse: number;
  costPerMonth: number;
}

export const SKINCARE_PRESETS = [
  { id: 'serum', label: '精華0.5ml', amount: 0.5 },
  { id: 'cream', label: '面霜1ml', amount: 1 },
  { id: 'sunscreen', label: '防曬1ml', amount: 1 },
  { id: 'toner', label: '化妝水2ml', amount: 2 },
] as const;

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

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcSkincareUsage(input: SkincareUsageInput): SkincareUsageResult {
  const vol = Number.isFinite(input.totalVolume) && input.totalVolume > 0 ? input.totalVolume : 0;
  const price = Number.isFinite(input.totalPrice) && input.totalPrice > 0 ? input.totalPrice : 0;
  const perUse = Number.isFinite(input.amountPerUse) && input.amountPerUse > 0 ? input.amountPerUse : 0;
  const perDay = Number.isFinite(input.usesPerDay) && input.usesPerDay > 0 ? input.usesPerDay : 0;

  if (vol === 0 || perUse === 0 || perDay === 0) {
    return {
      valid: false,
      daysAvailable: 0,
      weeksApprox: 0,
      monthsApprox: 0,
      restockDateIso: '',
      costPerUse: 0,
      costPerMonth: 0,
    };
  }

  const dailyUsage = perUse * perDay;
  const daysAvailable = Math.floor(vol / dailyUsage);
  const totalUses = vol / perUse;
  const costPerUse = price > 0 ? round2(price / totalUses) : 0;
  const costPerMonth = price > 0 ? round2(costPerUse * perDay * 30) : 0;

  const baseDt = parseIsoUtc(input.startDateIso);
  let restockDateIso = '';
  if (baseDt) {
    const restockDt = new Date(baseDt.getTime());
    restockDt.setUTCDate(restockDt.getUTCDate() + daysAvailable);
    restockDateIso = toIsoUtc(restockDt);
  }

  return {
    valid: true,
    daysAvailable,
    weeksApprox: round1(daysAvailable / 7),
    monthsApprox: round1(daysAvailable / 30),
    restockDateIso,
    costPerUse,
    costPerMonth,
  };
}
