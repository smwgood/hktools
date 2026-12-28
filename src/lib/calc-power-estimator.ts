export const DEFAULT_EXAMPLE_RATE = 1.5;

export interface AppliancePowerInput {
  watts: number; // 功率(W)
  hoursPerDay: number; // 每日使用時數
  daysPerMonth: number; // 賬單期/使用日數(不假設必為30日)
  ratePerKwh: number; // 每度電參考價($/kWh)
  dutyCyclePct?: number; // 實際運轉比例(%，預設100；變頻/雪櫃/冷氣可調低)
}

export interface AppliancePowerResult {
  valid: boolean;
  error?: string;
  dailyKwh: number;
  monthlyKwh: number;
  dailyCost: number;
  monthlyCost: number;
  effectiveWatts: number;
  isExampleRate: boolean;
  rateLabel: string;
}

export interface MeterDiffInput {
  previousReading: number; // 上期度數
  currentReading: number; // 本期度數
  ratePerKwh: number; // 每度電參考價($/kWh)
}

export interface MeterDiffResult {
  valid: boolean;
  error?: string;
  usedKwh: number;
  estimatedCost: number;
  isExampleRate: boolean;
  rateLabel: string;
}

export interface StandbyItem {
  id: string;
  label: string;
  watts: number;
  qty: number;
}

export interface StandbyResult {
  valid: boolean;
  totalWatts: number;
  totalItems: number;
  annualKwh: number;
  annualCost: number;
  monthlyCost: number;
  isExampleRate: boolean;
  rateLabel: string;
}

export interface AppliancePreset {
  id: string;
  label: string;
  watts: number;
  hours: number;
  dutyPct: number;
  note?: string;
}

export const APPLIANCE_PRESETS: AppliancePreset[] = [
  { id: 'ac-1', label: '1匹冷氣750W', watts: 750, hours: 8, dutyPct: 60, note: '變頻冷氣唔會全程行盡額定功率' },
  { id: 'ac-1.5', label: '1.5匹冷氣1100W', watts: 1100, hours: 8, dutyPct: 60, note: '變頻冷氣唔會全程行盡額定功率' },
  { id: 'dehum', label: '抽濕機(回南天)300W', watts: 300, hours: 10, dutyPct: 80, note: '滿水或達設定濕度會暫停壓縮機' },
  { id: 'bath-heater', label: '浴室寶1200W', watts: 1200, hours: 1, dutyPct: 100 },
  { id: 'induction', label: '電磁爐1800W', watts: 1800, hours: 1, dutyPct: 70, note: '煮食火力會調節，唔係全程最大火' },
  { id: 'washer-dryer', label: '洗衣乾衣機1500W', watts: 1500, hours: 1.5, dutyPct: 65, note: '加熱與乾衣段最耗電' },
  { id: 'purifier', label: '空氣清新機45W', watts: 45, hours: 12, dutyPct: 100 },
  { id: 'router', label: '電腦路由器12W', watts: 12, hours: 24, dutyPct: 100 },
  { id: 'fridge', label: '雪櫃(平均)60W', watts: 60, hours: 24, dutyPct: 100, note: '壓縮機週期運轉，呢度已用平均功率例子' },
];

export const AC_HP_WATTS: Record<string, number> = {
  '0.75': 560,
  '1': 750,
  '1.5': 1100,
  '2': 1500,
  '2.5': 1900,
};

export const DEFAULT_STANDBY_ITEMS: StandbyItem[] = [
  { id: 'tv', label: '電視/機頂盒', watts: 6, qty: 1 },
  { id: 'router', label: '寬頻路由器', watts: 10, qty: 1 },
  { id: 'charger', label: '手機充電器(長插)', watts: 0.5, qty: 2 },
  { id: 'micro', label: '微波爐/電飯煲待機', watts: 3, qty: 1 },
];

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function getRateLabel(ratePerKwh: number): { isExampleRate: boolean; rateLabel: string } {
  const isExampleRate = Math.abs(ratePerKwh - DEFAULT_EXAMPLE_RATE) < 1e-6;
  return {
    isExampleRate,
    rateLabel: isExampleRate ? '以例子價估算，非賬單金額' : '按自訂單價估算，非賬單金額',
  };
}

export function calcBillAverageRate(billAmount: number, totalKwh: number): { valid: boolean; avgRate: number } {
  if (!Number.isFinite(billAmount) || billAmount < 0 || !Number.isFinite(totalKwh) || totalKwh <= 0) {
    return { valid: false, avgRate: 0 };
  }
  return { valid: true, avgRate: Math.round((billAmount / totalKwh) * 1000) / 1000 };
}

export function getAcDutySuggestion(inverter: boolean, season: 'summer' | 'winter'): number {
  if (inverter) return season === 'summer' ? 55 : 35;
  return season === 'summer' ? 75 : 50;
}

export function calcWaterHeaterDailyKwh(
  kind: 'instant' | 'storage',
  kw: number,
  showerMinutes: number,
  storageLiters = 25
): number {
  if (!Number.isFinite(kw) || kw <= 0 || !Number.isFinite(showerMinutes) || showerMinutes <= 0) return 0;
  if (kind === 'instant') {
    return round2(kw * (showerMinutes / 60));
  }
  // 儲水式：按淋浴耗用及保溫損耗粗略估算
  const heatingKwh = (Math.max(10, storageLiters) * 0.045) * (showerMinutes / 15);
  return round2(Math.min(kw * 1.5, heatingKwh + 0.35));
}

export function calcAppliancePower(input: AppliancePowerInput): AppliancePowerResult {
  const fail = (error: string): AppliancePowerResult => ({
    valid: false,
    error,
    dailyKwh: 0,
    monthlyKwh: 0,
    dailyCost: 0,
    monthlyCost: 0,
    effectiveWatts: 0,
    isExampleRate: true,
    rateLabel: '以例子價估算，非賬單金額',
  });

  if (!Number.isFinite(input.watts) || input.watts <= 0) {
    return fail('請輸入大於0嘅電器功率(W)');
  }
  if (!Number.isFinite(input.hoursPerDay) || input.hoursPerDay <= 0) {
    return fail('請輸入大於0嘅每日使用時數');
  }
  if (input.hoursPerDay > 24) {
    return fail('每日使用時數唔可以超過24小時');
  }
  if (!Number.isFinite(input.daysPerMonth) || input.daysPerMonth <= 0 || input.daysPerMonth > 366) {
    return fail('賬單期/使用日數必須介乎1至366日');
  }
  const dutyPct = input.dutyCyclePct ?? 100;
  if (!Number.isFinite(dutyPct) || dutyPct <= 0 || dutyPct > 100) {
    return fail('實際運轉比例必須介乎1%至100%');
  }
  if (!Number.isFinite(input.ratePerKwh) || input.ratePerKwh < 0) {
    return fail('每度電單價唔可以係負數');
  }

  const effectiveWatts = input.watts * (dutyPct / 100);
  const dailyKwhRaw = (effectiveWatts * input.hoursPerDay) / 1000;
  const monthlyKwhRaw = dailyKwhRaw * input.daysPerMonth;
  const { isExampleRate, rateLabel } = getRateLabel(input.ratePerKwh);

  return {
    valid: true,
    dailyKwh: round2(dailyKwhRaw),
    monthlyKwh: round2(monthlyKwhRaw),
    dailyCost: round2(dailyKwhRaw * input.ratePerKwh),
    monthlyCost: round2(monthlyKwhRaw * input.ratePerKwh),
    effectiveWatts: round2(effectiveWatts),
    isExampleRate,
    rateLabel,
  };
}

export function calcMeterDiff(input: MeterDiffInput): MeterDiffResult {
  const prev = Number.isFinite(input.previousReading) ? input.previousReading : Number.NaN;
  const curr = Number.isFinite(input.currentReading) ? input.currentReading : Number.NaN;
  const rate = Number.isFinite(input.ratePerKwh) ? input.ratePerKwh : Number.NaN;

  if (Number.isNaN(prev) || Number.isNaN(curr) || prev < 0 || curr < 0) {
    return {
      valid: false,
      error: '請輸入有效嘅正數度數',
      usedKwh: 0,
      estimatedCost: 0,
      isExampleRate: true,
      rateLabel: '以例子價估算，非賬單金額',
    };
  }
  if (Number.isNaN(rate) || rate < 0) {
    return {
      valid: false,
      error: '每度電單價唔可以係負數',
      usedKwh: 0,
      estimatedCost: 0,
      isExampleRate: true,
      rateLabel: '以例子價估算，非賬單金額',
    };
  }
  if (curr < prev) {
    return {
      valid: false,
      error: '本期度數細過上期度數：請核對小數點、有冇睇錯上期或更換電錶，系統唔會顯示負數結果。',
      usedKwh: 0,
      estimatedCost: 0,
      isExampleRate: true,
      rateLabel: '以例子價估算，非賬單金額',
    };
  }

  const usedRaw = curr - prev;
  const { isExampleRate, rateLabel } = getRateLabel(rate);
  return {
    valid: true,
    usedKwh: round2(usedRaw),
    estimatedCost: round2(usedRaw * rate),
    isExampleRate,
    rateLabel,
  };
}

export function calcStandbyAnnual(items: StandbyItem[], ratePerKwh: number): StandbyResult {
  const safeRate = Number.isFinite(ratePerKwh) && ratePerKwh >= 0 ? ratePerKwh : DEFAULT_EXAMPLE_RATE;
  let totalWatts = 0;
  let totalItems = 0;
  for (const item of items) {
    const w = Number.isFinite(item.watts) && item.watts > 0 ? item.watts : 0;
    const q = Number.isFinite(item.qty) && item.qty > 0 ? Math.floor(item.qty) : 0;
    totalWatts += w * q;
    totalItems += q;
  }
  const annualKwh = (totalWatts * 24 * 365) / 1000;
  const annualCost = annualKwh * safeRate;
  const { isExampleRate, rateLabel } = getRateLabel(safeRate);
  return {
    valid: totalWatts >= 0,
    totalWatts: round2(totalWatts),
    totalItems,
    annualKwh: round2(annualKwh),
    annualCost: round2(annualCost),
    monthlyCost: round2(annualCost / 12),
    isExampleRate,
    rateLabel,
  };
}
