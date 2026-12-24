export interface AppliancePowerInput {
  watts: number; // 功率（瓦特 W）
  hoursPerDay: number; // 每日使用時數
  daysPerMonth: number; // 每月使用日數（預設 30）
  ratePerKwh: number; // 每度電參考價（HK$/kWh）
}

export interface AppliancePowerResult {
  valid: boolean;
  dailyKwh: number;
  monthlyKwh: number;
  dailyCost: number;
  monthlyCost: number;
}

export interface MeterDiffInput {
  previousReading: number; // 上期度數
  currentReading: number; // 本期度數
  ratePerKwh: number; // 每度電參考價（HK$/kWh）
}

export interface MeterDiffResult {
  valid: boolean;
  error?: string;
  usedKwh: number;
  estimatedCost: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcAppliancePower(input: AppliancePowerInput): AppliancePowerResult {
  const watts = Number.isFinite(input.watts) && input.watts > 0 ? input.watts : 0;
  const hours = Number.isFinite(input.hoursPerDay) && input.hoursPerDay > 0 ? Math.min(24, input.hoursPerDay) : 0;
  const days = Number.isFinite(input.daysPerMonth) && input.daysPerMonth > 0 ? input.daysPerMonth : 30;
  const rate = Number.isFinite(input.ratePerKwh) && input.ratePerKwh >= 0 ? input.ratePerKwh : 0;

  if (watts === 0 || hours === 0) {
    return {
      valid: false,
      dailyKwh: 0,
      monthlyKwh: 0,
      dailyCost: 0,
      monthlyCost: 0,
    };
  }

  const dailyKwhRaw = (watts * hours) / 1000;
  const monthlyKwhRaw = dailyKwhRaw * days;
  const dailyCostRaw = dailyKwhRaw * rate;
  const monthlyCostRaw = monthlyKwhRaw * rate;

  return {
    valid: true,
    dailyKwh: round2(dailyKwhRaw),
    monthlyKwh: round2(monthlyKwhRaw),
    dailyCost: round2(dailyCostRaw),
    monthlyCost: round2(monthlyCostRaw),
  };
}

export function calcMeterDiff(input: MeterDiffInput): MeterDiffResult {
  const prev = Number.isFinite(input.previousReading) ? input.previousReading : Number.NaN;
  const curr = Number.isFinite(input.currentReading) ? input.currentReading : Number.NaN;
  const rate = Number.isFinite(input.ratePerKwh) && input.ratePerKwh >= 0 ? input.ratePerKwh : 0;

  if (Number.isNaN(prev) || Number.isNaN(curr) || prev < 0 || curr < 0) {
    return {
      valid: false,
      error: '請輸入有效嘅正數度數',
      usedKwh: 0,
      estimatedCost: 0,
    };
  }

  if (curr < prev) {
    return {
      valid: false,
      error: '本期度數唔可以細過上期度數',
      usedKwh: 0,
      estimatedCost: 0,
    };
  }

  const usedRaw = curr - prev;
  const costRaw = usedRaw * rate;

  return {
    valid: true,
    usedKwh: round2(usedRaw),
    estimatedCost: round2(costRaw),
  };
}
