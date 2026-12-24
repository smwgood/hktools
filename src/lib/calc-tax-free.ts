export interface TaxFreePreset {
  id: string;
  label: string;
  currency: string;
  threshold: number;
  taxRatePercent: number;
  feePercent: number;
  rateToHkd: number;
}

export const TAX_FREE_PRESETS: TaxFreePreset[] = [
  { id: 'jp', label: '日本(JPY)', currency: 'JPY', threshold: 5500, taxRatePercent: 10, feePercent: 1.55, rateToHkd: 0.052 },
  { id: 'tw', label: '台灣(TWD)', currency: 'TWD', threshold: 2000, taxRatePercent: 5, feePercent: 1.0, rateToHkd: 0.24 },
  { id: 'kr', label: '韓國(KRW)', currency: 'KRW', threshold: 15000, taxRatePercent: 10, feePercent: 2.0, rateToHkd: 0.0057 },
  { id: 'th', label: '泰國(THB)', currency: 'THB', threshold: 2000, taxRatePercent: 7, feePercent: 1.5, rateToHkd: 0.22 },
  { id: 'eu', label: '歐洲(EUR參考)', currency: 'EUR', threshold: 100, taxRatePercent: 20, feePercent: 4.0, rateToHkd: 8.42 },
  { id: 'custom', label: '自訂地區', currency: '', threshold: 0, taxRatePercent: 10, feePercent: 0, rateToHkd: 1 },
];

export interface TaxFreeInput {
  spendForeign: number; // 含稅消費總額(外幣)
  thresholdForeign: number; // 退稅門檻(外幣)
  taxRatePercent: number; // 當地稅率(%)
  feePercent: number; // 退稅手續費(%)
  rateToHkd: number; // 1外幣兌幾多港元
}

export interface TaxFreeResult {
  valid: boolean;
  isEligible: boolean;
  shortfallForeign: number;
  grossTaxForeign: number;
  feeForeign: number;
  netRefundForeign: number;
  netRefundHkd: number;
  effectivePriceForeign: number;
  effectivePriceHkd: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcTaxFree(input: TaxFreeInput): TaxFreeResult {
  const spend = nonNeg(input.spendForeign);
  const threshold = nonNeg(input.thresholdForeign);
  const taxPct = nonNeg(input.taxRatePercent);
  const feePct = nonNeg(input.feePercent);
  const rate = nonNeg(input.rateToHkd);

  if (spend <= 0) {
    return {
      valid: false,
      isEligible: false,
      shortfallForeign: threshold,
      grossTaxForeign: 0,
      feeForeign: 0,
      netRefundForeign: 0,
      netRefundHkd: 0,
      effectivePriceForeign: 0,
      effectivePriceHkd: 0,
    };
  }

  const isEligible = spend >= threshold;
  const shortfallForeign = isEligible ? 0 : round2(threshold - spend);

  // 由含稅金額反推稅額: tax = spend * taxPct / (100 + taxPct)
  const grossTax = taxPct > 0 ? (spend * taxPct) / (100 + taxPct) : 0;
  const fee = isEligible ? (spend * feePct) / 100 : 0;
  const netRefund = isEligible ? Math.max(0, grossTax - fee) : 0;
  const effectivePrice = spend - netRefund;

  return {
    valid: true,
    isEligible,
    shortfallForeign,
    grossTaxForeign: round2(grossTax),
    feeForeign: round2(fee),
    netRefundForeign: round2(netRefund),
    netRefundHkd: round2(netRefund * rate),
    effectivePriceForeign: round2(effectivePrice),
    effectivePriceHkd: round2(effectivePrice * rate),
  };
}
