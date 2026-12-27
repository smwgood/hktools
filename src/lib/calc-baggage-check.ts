export type BaggageType = 'carry-on' | 'checked';
export type MultiBagKind = 'carry-on' | 'checked' | 'shopping';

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
    label: '通用手提(7千克/56×36×23cm)',
    type: 'carry-on',
    maxL: 56,
    maxW: 36,
    maxH: 23,
    maxSumCm: 115,
    maxWeightKg: 7,
  },
  {
    id: 'carry-on-10kg',
    label: '手提寬鬆(10千克/56×36×23cm)',
    type: 'carry-on',
    maxL: 56,
    maxW: 36,
    maxH: 23,
    maxSumCm: 115,
    maxWeightKg: 10,
  },
  {
    id: 'checked-20kg',
    label: '通用寄艙(20千克/三邊和158cm)',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 20,
  },
  {
    id: 'checked-23kg',
    label: '通用寄艙(23千克/三邊和158cm)',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 23,
  },
  {
    id: 'checked-30kg',
    label: '通用寄艙(30千克/三邊和158cm)',
    type: 'checked',
    maxL: 0,
    maxW: 0,
    maxH: 0,
    maxSumCm: 158,
    maxWeightKg: 30,
  },
];

export interface SuitcaseInchPreset {
  inch: number;
  label: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export const SUITCASE_INCH_PRESETS: SuitcaseInchPreset[] = [
  { inch: 20, label: '20吋(登機箱約數)', lengthCm: 55, widthCm: 35, heightCm: 22 },
  { inch: 24, label: '24吋(中喼約數)', lengthCm: 66, widthCm: 44, heightCm: 26 },
  { inch: 28, label: '28吋(大喼約數)', lengthCm: 76, widthCm: 50, heightCm: 30 },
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
  incomplete: boolean; // 只填咗部分資料(例如得重量無尺寸)
  sumCm: number;
  passed: boolean;
  issues: string[];
  overSumCm: number;
  overWeightKg: number;
  remainSumCm: number | null; // positive = spare, negative = over
  remainWeightKg: number | null; // positive = spare, negative = over
  sideMargins: Array<{ label: string; diffCm: number }> | null;
}

export interface TripWeightInput {
  emptyCaseKg: number;
  outboundItemsKg: number;
  souvenirReserveKg: number;
  maxWeightKg: number;
  extraFeePerKg?: number;
}

export interface TripWeightResult {
  valid: boolean;
  outboundTotalKg: number;
  returnTotalKg: number;
  outboundRemainKg: number;
  returnRemainKg: number;
  needExtraKg: number;
  estExtraFee: number | null;
}

export interface MultiBagItem {
  id: string;
  kind: MultiBagKind;
  qty: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKg: number;
}

export interface MultiBagCheckResult {
  totalPieces: number;
  totalWeightKg: number;
  totalPassed: boolean;
  allItemsPassed: boolean;
  itemResults: Array<{
    id: string;
    kind: MultiBagKind;
    qty: number;
    passed: boolean;
    issues: string[];
    sumCm: number;
  }>;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function formatMargin(val: number, unit: string): string {
  const r = round1(val);
  if (r > 0) return `剩+${r}${unit}`;
  if (r === 0) return `啱啱好0${unit}`;
  return `超${Math.abs(r)}${unit}`;
}

/**
 * 檢查行李尺寸(單邊與三邊和)及重量是否符合上限
 * 即使只填重量且已超重，都會即時返回 passed: false 與超重數值
 */
export function checkBaggage(input: BaggageCheckInput): BaggageCheckResult {
  const l = nonNeg(input.lengthCm);
  const w = nonNeg(input.widthCm);
  const h = nonNeg(input.heightCm);
  const wt = nonNeg(input.weightKg);

  const hasDims = l > 0 && w > 0 && h > 0;
  const hasAnyDim = l > 0 || w > 0 || h > 0;
  const hasWt = wt > 0;

  if (!hasAnyDim && !hasWt) {
    return {
      valid: false,
      incomplete: true,
      sumCm: 0,
      passed: false,
      issues: [],
      overSumCm: 0,
      overWeightKg: 0,
      remainSumCm: null,
      remainWeightKg: null,
      sideMargins: null,
    };
  }

  const incomplete = !(hasDims && hasWt);
  const sumCm = hasDims ? round1(l + w + h) : 0;
  const issues: string[] = [];
  let sideMargins: Array<{ label: string; diffCm: number }> | null = null;

  if (input.maxL > 0 && input.maxW > 0 && input.maxH > 0 && hasDims) {
    const actualSorted = [l, w, h].sort((a, b) => b - a);
    const limitSorted = [input.maxL, input.maxW, input.maxH].sort((a, b) => b - a);
    sideMargins = [
      { label: '最長邊', diffCm: round1(limitSorted[0] - actualSorted[0]) },
      { label: '中邊', diffCm: round1(limitSorted[1] - actualSorted[1]) },
      { label: '最窄邊', diffCm: round1(limitSorted[2] - actualSorted[2]) },
    ];
    if (actualSorted[0] > limitSorted[0]) {
      issues.push(`最長邊超出${round1(actualSorted[0] - limitSorted[0])}cm`);
    }
    if (actualSorted[1] > limitSorted[1]) {
      issues.push(`中邊超出${round1(actualSorted[1] - limitSorted[1])}cm`);
    }
    if (actualSorted[2] > limitSorted[2]) {
      issues.push(`最窄邊超出${round1(actualSorted[2] - limitSorted[2])}cm`);
    }
  }

  let overSumCm = 0;
  let remainSumCm: number | null = null;
  if (input.maxSumCm > 0 && hasDims) {
    remainSumCm = round1(input.maxSumCm - sumCm);
    if (sumCm > input.maxSumCm) {
      overSumCm = round1(sumCm - input.maxSumCm);
      issues.push(`三邊總和超出${overSumCm}cm(${sumCm}>${input.maxSumCm}cm)`);
    }
  }

  let overWeightKg = 0;
  let remainWeightKg: number | null = null;
  if (input.maxWeightKg > 0 && hasWt) {
    remainWeightKg = round1(input.maxWeightKg - wt);
    if (wt > input.maxWeightKg) {
      overWeightKg = round1(wt - input.maxWeightKg);
      issues.push(`重量超重${overWeightKg}kg(${wt}>${input.maxWeightKg}kg)`);
    }
  }

  return {
    valid: true,
    incomplete,
    sumCm,
    passed: issues.length === 0,
    issues,
    overSumCm,
    overWeightKg,
    remainSumCm,
    remainWeightKg,
    sideMargins,
  };
}

export function calcTripWeight(input: TripWeightInput): TripWeightResult {
  const empty = nonNeg(input.emptyCaseKg);
  const outItems = nonNeg(input.outboundItemsKg);
  const reserve = nonNeg(input.souvenirReserveKg);
  const maxWt = nonNeg(input.maxWeightKg);
  const fee = nonNeg(input.extraFeePerKg ?? 0);

  if (maxWt <= 0) {
    return {
      valid: false,
      outboundTotalKg: 0,
      returnTotalKg: 0,
      outboundRemainKg: 0,
      returnRemainKg: 0,
      needExtraKg: 0,
      estExtraFee: null,
    };
  }

  const outboundTotalKg = round1(empty + outItems);
  const returnTotalKg = round1(outboundTotalKg + reserve);
  const outboundRemainKg = round1(maxWt - outboundTotalKg);
  const returnRemainKg = round1(maxWt - returnTotalKg);
  const needExtraKg = returnRemainKg < 0 ? round1(Math.abs(returnRemainKg)) : 0;
  const estExtraFee = needExtraKg > 0 && fee > 0 ? Math.round(Math.ceil(needExtraKg) * fee) : null;

  return {
    valid: true,
    outboundTotalKg,
    returnTotalKg,
    outboundRemainKg,
    returnRemainKg,
    needExtraKg,
    estExtraFee,
  };
}

export function checkMultiBags(
  items: MultiBagItem[],
  perItemMaxSumCm: number,
  perItemMaxWeightKg: number,
  totalMaxWeightKg: number
): MultiBagCheckResult {
  let totalPieces = 0;
  let totalWeightKg = 0;
  let allItemsPassed = true;

  const itemResults = items.map((item) => {
    const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
    const singleWt = nonNeg(item.weightKg);
    const l = nonNeg(item.lengthCm);
    const w = nonNeg(item.widthCm);
    const h = nonNeg(item.heightCm);
    const hasDims = l > 0 && w > 0 && h > 0;
    const sumCm = hasDims ? round1(l + w + h) : 0;
    const issues: string[] = [];

    if (qty > 0) {
      totalPieces += qty;
      totalWeightKg += singleWt * qty;
      if (perItemMaxSumCm > 0 && hasDims && sumCm > perItemMaxSumCm) {
        issues.push(`單件三邊和超${round1(sumCm - perItemMaxSumCm)}cm`);
      }
      if (perItemMaxWeightKg > 0 && singleWt > perItemMaxWeightKg) {
        issues.push(`單件超重${round1(singleWt - perItemMaxWeightKg)}kg`);
      }
    }

    const passed = issues.length === 0;
    if (!passed) allItemsPassed = false;
    return { id: item.id, kind: item.kind, qty, passed, issues, sumCm };
  });

  totalWeightKg = round1(totalWeightKg);
  const totalPassed = totalMaxWeightKg <= 0 || totalWeightKg <= totalMaxWeightKg;

  return {
    totalPieces,
    totalWeightKg,
    totalPassed,
    allItemsPassed,
    itemResults,
  };
}
