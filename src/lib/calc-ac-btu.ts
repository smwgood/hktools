export type AreaInputUnit = 'sqft' | 'sqm';
export type CeilingHeight = 'standard' | 'high' | 'extra-high';

export interface AcBtuInput {
  area: number; // 房間面積
  areaUnit: AreaInputUnit; // 'sqft' | 'sqm'
  ceiling: CeilingHeight; // 樓底高度
  westFacing: boolean; // 是否西斜／太陽直曬
  topFloor: boolean; // 是否頂樓／天台對落
  people: number; // 主要活動人數
}

export interface AcBtuResult {
  valid: boolean;
  areaSqft: number;
  baseBtu: number;
  recommendedBtu: number;
  minBtu: number;
  maxBtu: number;
  suggestedHpLabel: string;
}

const SQFT_PER_SQM = 10.7639104;

const CEILING_MULTIPLIER: Record<CeilingHeight, number> = {
  standard: 1.0, // 約 8–9 呎
  high: 1.12, // 約 9.5–11 呎
  'extra-high': 1.25, // 11 呎以上
};

const HP_TIERS: { maxBtu: number; label: string }[] = [
  { maxBtu: 7500, label: '3/4 匹' },
  { maxBtu: 9500, label: '1 匹' },
  { maxBtu: 13000, label: '1.5 匹' },
  { maxBtu: 19000, label: '2 匹' },
  { maxBtu: 24500, label: '2.5 匹' },
  { maxBtu: 30000, label: '3 匹' },
];

export function pickSuggestedHp(btu: number): string {
  if (!Number.isFinite(btu) || btu <= 0) return '—';
  for (const tier of HP_TIERS) {
    if (btu <= tier.maxBtu) return tier.label;
  }
  return '3 匹以上（建議分拆兩部或專業評估）';
}

/**
 * 冷氣機匹數與 BTU/h 估算邏輯（純前端生活參考估算）
 */
export function calcAcBtu(input: AcBtuInput): AcBtuResult {
  const rawArea = Number.isFinite(input.area) ? input.area : 0;
  if (rawArea <= 0) {
    return {
      valid: false,
      areaSqft: 0,
      baseBtu: 0,
      recommendedBtu: 0,
      minBtu: 0,
      maxBtu: 0,
      suggestedHpLabel: '—',
    };
  }

  const areaSqft =
    input.areaUnit === 'sqm' ? rawArea * SQFT_PER_SQM : rawArea;

  // 香港住宅一般經驗值：約每平方呎 70–85 BTU/h，基準取 75 BTU/h
  const baseBtu = Math.round(areaSqft * 75);

  let multiplier = CEILING_MULTIPLIER[input.ceiling] ?? 1.0;
  if (input.westFacing) multiplier += 0.15;
  if (input.topFloor) multiplier += 0.15;

  const people = Number.isFinite(input.people) && input.people > 0 ? Math.floor(input.people) : 1;
  // 超過 2 人，每人額外增加約 600 BTU/h
  const peopleExtraBtu = Math.max(0, people - 2) * 600;

  const recommendedBtu = Math.round((baseBtu * multiplier + peopleExtraBtu) / 100) * 100;
  const minBtu = Math.round((recommendedBtu * 0.92) / 100) * 100;
  const maxBtu = Math.round((recommendedBtu * 1.1) / 100) * 100;

  return {
    valid: true,
    areaSqft: Math.round(areaSqft * 10) / 10,
    baseBtu,
    recommendedBtu,
    minBtu,
    maxBtu,
    suggestedHpLabel: pickSuggestedHp(recommendedBtu),
  };
}
