export type InputMode = 'tax-included' | 'tax-excluded';
export type FeeMode = 'none' | 'percent-of-excluded' | 'percent-of-tax' | 'fixed';

export interface JpTaxFreeInput {
  amount10: number; // 10% 一般商品金額
  amount8: number; // 8% 食品／非酒精飲品金額
  inputMode: InputMode;
  feeMode: FeeMode;
  feeValue: number; // 例如 1.55（代表 1.55%）或固定日圓數
  jpyToHkdRate: number; // 每 1 日圓兌幾多港幣（例如 0.052）
}

export interface JpTaxFreeResult {
  excluded10: number;
  tax10: number;
  excluded8: number;
  tax8: number;
  totalExcluded: number;
  totalTax: number;
  totalIncluded: number;
  isEligible: boolean;
  shortfallExcluded: number;
  feeYen: number;
  netRefundYen: number;
  netRefundHkd: number;
  effectiveRefundRate: number;
}

const THRESHOLD_EXCLUDED_YEN = 5000;

function sanitizeNonNegativeInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

function sanitizeNonNegativeNumber(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

/**
 * 日本新制退稅計算機（2026/11 先付後退，未稅滿 ¥5,000）
 * 全程採用整數運算避免 JavaScript 浮點數誤差
 */
export function calcJpTaxFree(input: JpTaxFreeInput): JpTaxFreeResult {
  const amount10 = sanitizeNonNegativeInt(input.amount10);
  const amount8 = sanitizeNonNegativeInt(input.amount8);
  const feeValue = sanitizeNonNegativeNumber(input.feeValue);
  const jpyToHkdRate = sanitizeNonNegativeNumber(input.jpyToHkdRate);

  let excluded10 = 0;
  let tax10 = 0;
  let excluded8 = 0;
  let tax8 = 0;
  let included10 = 0;
  let included8 = 0;

  if (input.inputMode === 'tax-included') {
    excluded10 = Math.floor((amount10 * 100) / 110);
    tax10 = amount10 - excluded10;
    included10 = amount10;

    excluded8 = Math.floor((amount8 * 100) / 108);
    tax8 = amount8 - excluded8;
    included8 = amount8;
  } else {
    excluded10 = amount10;
    tax10 = Math.floor((amount10 * 10) / 100);
    included10 = amount10 + tax10;

    excluded8 = amount8;
    tax8 = Math.floor((amount8 * 8) / 100);
    included8 = amount8 + tax8;
  }

  const totalExcluded = excluded10 + excluded8;
  const totalTax = tax10 + tax8;
  const totalIncluded = included10 + included8;

  const isEligible = totalExcluded >= THRESHOLD_EXCLUDED_YEN;
  const shortfallExcluded = isEligible ? 0 : THRESHOLD_EXCLUDED_YEN - totalExcluded;

  let feeYen = 0;
  if (input.feeMode === 'percent-of-excluded') {
    feeYen = Math.round((totalExcluded * feeValue) / 100);
  } else if (input.feeMode === 'percent-of-tax') {
    feeYen = Math.round((totalTax * feeValue) / 100);
  } else if (input.feeMode === 'fixed') {
    feeYen = Math.round(feeValue);
  }

  const netRefundYen = isEligible ? Math.max(0, totalTax - feeYen) : 0;
  const netRefundHkd = Math.round(netRefundYen * jpyToHkdRate * 100) / 100;
  const effectiveRefundRate =
    totalIncluded > 0 ? Math.round((netRefundYen / totalIncluded) * 10000) / 100 : 0;

  return {
    excluded10,
    tax10,
    excluded8,
    tax8,
    totalExcluded,
    totalTax,
    totalIncluded,
    isEligible,
    shortfallExcluded,
    feeYen,
    netRefundYen,
    netRefundHkd,
    effectiveRefundRate,
  };
}
