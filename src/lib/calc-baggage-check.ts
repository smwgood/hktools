export type BaggageType = 'carry-on' | 'checked';

export interface BaggagePreset {
  id: string;
  label: string;
  type: BaggageType;
  maxL: number;
  maxW: number;
  maxH: number;
  maxSumCm: number;
  maxWeightKg: number;
}

export const BAGGAGE_PRESETS: BaggagePreset[] = [
  {
    id: 'carry-on-7kg',
    label: '常見手提（7 kg / 56×36×23）',
    type: 'carry-on',
    maxL: 56,
    maxW: 36,
    maxH: 23,
    maxSumCm: 115,
    maxWeightKg: 7,
  },
  {
    id: 'carry-on-10kg',
    label: '手提寬鬆（10 kg / 56×36×23）',
    type: 'carry-on',
    maxL: 56,
    maxW: 36,
    maxH: 23,
    maxSumCm: 115,
    maxWeightKg: 10,
  },
  {
    id: 'checked-20kg',
    label: '常見寄艙（20 kg / 三邊和 158）',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 20,
  },
  {
    id: 'checked-23kg',
    label: '常見寄艙（23 kg / 三邊和 158）',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 23,
  },
  {
    id: 'checked-30kg',
    label: '常見寄艙（30 kg / 三邊和 158）',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 30,
  },
];

export interface BaggageCheckInput {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKg: number;
  maxL: number;
  maxW: number;
  maxH: number;
  maxSumCm: number;
  maxWeightKg: number;
}

export interface BaggageCheckResult {
  valid: boolean;
  sumCm: number;
  passed: boolean;
  issues: string[];
  overSumCm: number;
  overWeightKg: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * 檢查行李尺寸（單邊與三邊和）及重量是否符合上限
 */
export function checkBaggage(input: BaggageCheckInput): BaggageCheckResult {
  const l = nonNeg(input.lengthCm);
  const w = nonNeg(input.widthCm);
  const h = nonNeg(input.heightCm);
  const wt = nonNeg(input.weightKg);

  if (l === 0 && w === 0 && h === 0 && wt === 0) {
    return {
      valid: false,
      sumCm: 0,
      passed: false,
      issues: [],
      overSumCm: 0,
      overWeightKg: 0,
    };
  }

  const sumCm = round1(l + w + h);
  const issues: string[] = [];

  // 若有限制單邊，按「由大到小」排序配對，避免用戶將長闊高調轉輸入導致誤判
  if (input.maxL > 0 && input.maxW > 0 && input.maxH > 0 && (l > 0 || w > 0 || h > 0)) {
    const actualSorted = [l, w, h].sort((a, b) => b - a);
    const limitSorted = [input.maxL, input.maxW, input.maxH].sort((a, b) => b - a);
    if (actualSorted[0] > limitSorted[0]) {
      issues.push(`最長邊超出 ${round1(actualSorted[0] - limitSorted[0])} cm`);
    }
    if (actualSorted[1] > limitSorted[1]) {
      issues.push(`中邊超出 ${round1(actualSorted[1] - limitSorted[1])} cm`);
    }
    if (actualSorted[2] > limitSorted[2]) {
      issues.push(`最窄邊超出 ${round1(actualSorted[2] - limitSorted[2])} cm`);
    }
  }

  let overSumCm = 0;
  if (input.maxSumCm > 0 && sumCm > input.maxSumCm) {
    overSumCm = round1(sumCm - input.maxSumCm);
    issues.push(`三邊總和超出 ${overSumCm} cm（${sumCm} > ${input.maxSumCm} cm）`);
  }

  let overWeightKg = 0;
  if (input.maxWeightKg > 0 && wt > input.maxWeightKg) {
    overWeightKg = round1(wt - input.maxWeightKg);
    issues.push(`重量超重 ${overWeightKg} kg（${wt} > ${input.maxWeightKg} kg）`);
  }

  return {
    valid: true,
    sumCm,
    passed: issues.length === 0,
    issues,
    overSumCm,
    overWeightKg,
  };
}
