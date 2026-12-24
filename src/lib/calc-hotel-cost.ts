export interface HotelCostInput {
  baseRatePerNight: number; // 每晚基本房價
  nights: number; // 入住晚數
  serviceFeePercent: number; // 服務費(%)
  taxPercent: number; // 稅項(%)
  fixedFeePerNight: number; // 每晚固定附加費/地方稅
}

export interface HotelCostResult {
  valid: boolean;
  baseSubtotal: number;
  serviceFeeTotal: number;
  taxTotal: number;
  fixedFeeTotal: number;
  grandTotal: number;
  avgPerNight: number;
  extraTotal: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * 酒店住宿連稅與服務費計數機
 * 以毫子(cents)整數計算，避開JS浮點數誤差
 */
export function calcHotelCost(input: HotelCostInput): HotelCostResult {
  const rate = nonNeg(input.baseRatePerNight);
  const nights = Number.isFinite(input.nights) && input.nights >= 1 ? Math.floor(input.nights) : 0;
  const servicePct = nonNeg(input.serviceFeePercent);
  const taxPct = nonNeg(input.taxPercent);
  const fixedPerNight = nonNeg(input.fixedFeePerNight);

  if (rate <= 0 || nights <= 0) {
    return {
      valid: false,
      baseSubtotal: 0,
      serviceFeeTotal: 0,
      taxTotal: 0,
      fixedFeeTotal: 0,
      grandTotal: 0,
      avgPerNight: 0,
      extraTotal: 0,
    };
  }

  const baseCents = Math.round(rate * 100) * nights;
  const serviceCents = Math.round((baseCents * servicePct) / 100);
  // 稅項一般連服務費一齊計
  const taxCents = Math.round(((baseCents + serviceCents) * taxPct) / 100);
  const fixedCents = Math.round(fixedPerNight * 100) * nights;
  const grandCents = baseCents + serviceCents + taxCents + fixedCents;
  const extraCents = grandCents - baseCents;

  return {
    valid: true,
    baseSubtotal: round2(baseCents / 100),
    serviceFeeTotal: round2(serviceCents / 100),
    taxTotal: round2(taxCents / 100),
    fixedFeeTotal: round2(fixedCents / 100),
    grandTotal: round2(grandCents / 100),
    avgPerNight: round2(grandCents / 100 / nights),
    extraTotal: round2(extraCents / 100),
  };
}
