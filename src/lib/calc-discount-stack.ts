export interface DiscountStackInput {
  originalPrice: number; // 原價
  thresholdAmount: number; // 滿額門檻(例:滿500)
  thresholdOff: number; // 滿額減金額(例:減50)
  stackThreshold: boolean; // 是否可累計疊加(例:滿1000減100)
  discount1Fold: number; // 第1層折數(例:85=八五折，100或0代表唔折)
  discount2Fold: number; // 第2層折數
  discount3Fold: number; // 第3層折數
  couponOff: number; // 額外現金券減免
}

export interface DiscountStackResult {
  valid: boolean;
  finalPrice: number;
  savedAmount: number;
  savedPercent: number;
  effectiveFold: number; // 等效幾多折(例:72即72折 / 7.2折)
  thresholdDeduction: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function foldToMultiplier(fold: number): number {
  if (!Number.isFinite(fold) || fold <= 0 || fold >= 100) return 1;
  // 容許用戶輸入8.5代表85折，或輸入85代表85折
  const normalized = fold <= 10 ? fold * 10 : fold;
  return normalized / 100;
}

export function calcDiscountStack(input: DiscountStackInput): DiscountStackResult {
  const original = nonNeg(input.originalPrice);
  if (original <= 0) {
    return {
      valid: false,
      finalPrice: 0,
      savedAmount: 0,
      savedPercent: 0,
      effectiveFold: 10,
      thresholdDeduction: 0,
    };
  }

  let current = original;
  let thresholdDeduction = 0;

  const threshold = nonNeg(input.thresholdAmount);
  const off = nonNeg(input.thresholdOff);
  if (threshold > 0 && off > 0 && current >= threshold) {
    const times = input.stackThreshold ? Math.floor(current / threshold) : 1;
    thresholdDeduction = times * off;
    current = Math.max(0, current - thresholdDeduction);
  }

  current = current * foldToMultiplier(input.discount1Fold);
  current = current * foldToMultiplier(input.discount2Fold);
  current = current * foldToMultiplier(input.discount3Fold);

  const coupon = nonNeg(input.couponOff);
  current = Math.max(0, current - coupon);

  const finalPrice = round2(current);
  const savedAmount = round2(Math.max(0, original - finalPrice));
  const savedPercent = round2((savedAmount / original) * 100);
  const effectiveFold = Math.round((finalPrice / original) * 100) / 10; // 例: 7.2 折

  return {
    valid: true,
    finalPrice,
    savedAmount,
    savedPercent,
    effectiveFold,
    thresholdDeduction: round2(thresholdDeduction),
  };
}
