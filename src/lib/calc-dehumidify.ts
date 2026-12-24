export type DehumidifyStandard = 'manufacturer' | 'emsd';

/** 業界與消委會常見經驗比例：機電署標準 (26.7°C / 60% RH) ≈ 廠標 (30°C / 80% RH) × 0.56 */
export const DEFAULT_CONVERSION_RATIO = 0.56;

export interface DehumidifyConvertInput {
  value: number; // 抽濕量 (L/日)
  from: DehumidifyStandard;
  ratio: number; // 標準 / 廠標 比例（預設 0.56）
}

export interface DehumidifyConvertResult {
  valid: boolean;
  manufacturerLpd: number; // 廠標 (30°C / 80% RH)
  emsdLpd: number; // 機電署標準 (26.7°C / 60% RH)
  ratioUsed: number;
}

export type RateUnit = 'l-per-day' | 'l-per-hour';

export interface TankFillInput {
  tankLiters: number; // 水箱容量 (L)
  rate: number; // 預計抽濕速度
  rateUnit: RateUnit; // 'l-per-day' | 'l-per-hour'
}

export interface TankFillResult {
  valid: boolean;
  hoursToFull: number;
  dailyLiters: number;
  fillsPerDay: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function convertDehumidifyRate(input: DehumidifyConvertInput): DehumidifyConvertResult {
  const val = Number.isFinite(input.value) && input.value > 0 ? input.value : 0;
  const ratio =
    Number.isFinite(input.ratio) && input.ratio > 0 && input.ratio <= 1.2
      ? input.ratio
      : DEFAULT_CONVERSION_RATIO;

  if (val === 0) {
    return {
      valid: false,
      manufacturerLpd: 0,
      emsdLpd: 0,
      ratioUsed: ratio,
    };
  }

  if (input.from === 'manufacturer') {
    return {
      valid: true,
      manufacturerLpd: round2(val),
      emsdLpd: round2(val * ratio),
      ratioUsed: ratio,
    };
  }

  return {
    valid: true,
    manufacturerLpd: round2(val / ratio),
    emsdLpd: round2(val),
    ratioUsed: ratio,
  };
}

export function calcTankFillTime(input: TankFillInput): TankFillResult {
  const tank = Number.isFinite(input.tankLiters) && input.tankLiters > 0 ? input.tankLiters : 0;
  const rate = Number.isFinite(input.rate) && input.rate > 0 ? input.rate : 0;

  if (tank === 0 || rate === 0) {
    return {
      valid: false,
      hoursToFull: 0,
      dailyLiters: 0,
      fillsPerDay: 0,
    };
  }

  const litersPerHour = input.rateUnit === 'l-per-day' ? rate / 24 : rate;
  const dailyLiters = input.rateUnit === 'l-per-day' ? rate : rate * 24;
  const hoursToFull = tank / litersPerHour;
  const fillsPerDay = dailyLiters / tank;

  return {
    valid: true,
    hoursToFull: round2(hoursToFull),
    dailyLiters: round2(dailyLiters),
    fillsPerDay: round2(fillsPerDay),
  };
}
