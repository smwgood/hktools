export type CoffeeCalcMode = 'from-coffee' | 'from-water';

export interface PourStage {
  label: string;
  timeRange: string;
  addWaterG: number;
  cumulativeWaterG: number;
}

export interface CoffeeRatioResult {
  valid: boolean;
  coffeeG: number;
  waterG: number;
  ratio: number;
  stages: PourStage[];
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function buildPourStages(coffeeG: number, waterG: number): PourStage[] {
  // 常見三段式手沖參考：悶蒸（粉重約 2 倍，至少 15% 水量）、第一段至 60%、第二段至 100%
  const bloom = Math.min(Math.round(waterG * 0.2), Math.max(Math.round(waterG * 0.12), Math.round(coffeeG * 2)));
  const stage2Cum = Math.round(waterG * 0.6);
  const stage2Add = Math.max(0, stage2Cum - bloom);
  const stage3Add = Math.max(0, Math.round(waterG) - stage2Cum);

  return [
    {
      label: '悶蒸（Bloom）',
      timeRange: '0:00 – 0:45',
      addWaterG: bloom,
      cumulativeWaterG: bloom,
    },
    {
      label: '第一段注水',
      timeRange: '0:45 – 1:30',
      addWaterG: stage2Add,
      cumulativeWaterG: stage2Cum,
    },
    {
      label: '第二段注水',
      timeRange: '1:30 – 2:30',
      addWaterG: stage3Add,
      cumulativeWaterG: Math.round(waterG),
    },
  ];
}

export function calcWaterFromCoffee(coffeeG: number, ratio: number): CoffeeRatioResult {
  const c = Number.isFinite(coffeeG) && coffeeG > 0 ? coffeeG : 0;
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 0;
  if (c === 0 || r === 0) {
    return { valid: false, coffeeG: 0, waterG: 0, ratio: 0, stages: [] };
  }
  const waterG = Math.round(c * r);
  return {
    valid: true,
    coffeeG: round1(c),
    waterG,
    ratio: round1(r),
    stages: buildPourStages(c, waterG),
  };
}

export function calcCoffeeFromWater(waterG: number, ratio: number): CoffeeRatioResult {
  const w = Number.isFinite(waterG) && waterG > 0 ? waterG : 0;
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 0;
  if (w === 0 || r === 0) {
    return { valid: false, coffeeG: 0, waterG: 0, ratio: 0, stages: [] };
  }
  const coffeeG = round1(w / r);
  const roundedWater = Math.round(w);
  return {
    valid: true,
    coffeeG,
    waterG: roundedWater,
    ratio: round1(r),
    stages: buildPourStages(coffeeG, roundedWater),
  };
}
