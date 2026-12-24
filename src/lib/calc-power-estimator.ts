export interface AppliancePowerInput {
  watts: number; // 功率 (W)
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

export interface MeterReadingInput {
  previousReading: number; // 上期度數 (kWh)
  currentReading: number; // 本期度數 (kWh)
  ratePerKwh: number; // 每度電參考價（HK$/kWh）
}

export interface MeterReadingResult {
  valid: boolean;
  error?: string;
  usedKwh: number;
  estimatedCost: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function calcAppliancePower(input: AppliancePowerInput): AppliancePowerResult {
  const watts = Number.isFinite(input.watts) && input.watts > 0 ? input.watts : 0;
  const hours = Number.isFinite(input.hoursPerDay) && input.hoursPerDay > 0 ? input.hoursPerDay : 0;
  const days =
    Number.isFinite(input.daysPerMonth) && input.daysPerMonth > 0 ? input.daysPerMonth : 30;
  const rate = Number.isFinite(input.ratePerKwh) && input.ratePerKwh > 0 ? input.ratePerKwh : 0;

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

  return {
    valid: true,
    dailyKwh: round3(dailyKwhRaw),
    monthlyKwh: round2(monthlyKwhRaw),
    dailyCost: round2(dailyKwhRaw * rate),
    monthlyCost: round2(monthlyKwhRaw * rate),
  };
}

export function calcMeterReading(input: MeterReadingInput): MeterReadingResult {
  const prev = Number.isFinite(input.previousReading) ? input.previousReading : -1;
  const curr = Number.isFinite(input.currentReading) ? input.currentReading : -1;
  const rate = Number.isFinite(input.ratePerKwh) && input.ratePerKwh > 0 ? input.ratePerKwh : 0;

  if (prev < 0 || curr < 0) {
    return {
      valid: false,
      error: '請輸入有效嘅正數電錶度數',
      usedKwh: 0,
      estimatedCost: 0,
    };
  }

  if (curr < prev) {
    return {
      valid: false,
      error: '本期度數唔可以小於上期度數',
      usedKwh: 0,
      estimatedCost: 0,
    };
  }

  const usedKwh = round2(curr - prev);
  const estimatedCost = round2(usedKwh * rate);

  return {
    valid: true,
    usedKwh,
    estimatedCost,
  };
}
