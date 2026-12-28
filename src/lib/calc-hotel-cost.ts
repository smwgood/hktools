export type TaxBaseMode = 'room_plus_service' | 'room_only';
export type FixedFeeUnit = 'per_room_night' | 'per_person_night' | 'per_room_stay';
export type CancelPenaltyType = 'first_night' | 'percent';

export interface HotelCostInput {
  baseRatePerNight: number; // 每晚基本房價(每間房)
  nights: number; // 入住晚數
  rooms?: number; // 房數(預設1)
  serviceFeePercent: number; // 服務費(%)
  taxPercent: number; // 稅項(%)
  serviceIncluded?: boolean; // 房價已包服務費
  taxIncluded?: boolean; // 房價已包稅
  taxBaseMode?: TaxBaseMode; // 只按房費計稅 / 房費加服務費計稅
  fixedFeeAmount?: number; // 固定附加費/地方稅(新欄位)
  fixedFeePerNight?: number; // 向下相容舊欄位(=per_room_night)
  fixedFeeUnit?: FixedFeeUnit; // 每房每晚 / 每人每晚 / 每房每程
  guests?: number; // 總住客人數(只用於每人每晚城市稅)
  currencyCode?: string; // 原幣別(例:JPY/TWD/USD/HKD)
  fxRate?: number; // 原幣兌港幣匯率(1原幣=?HK$)
  fxDate?: string; // 匯率日期(YYYY-MM-DD或文字)
  cardFeePercent?: number; // 信用卡外幣手續費(%)
  cancelPenaltyType?: CancelPenaltyType; // 取消罰金類型
  cancelPenaltyPercent?: number; // 總額百分比(%)
  prepaidAmount?: number; // 預付金額(原幣)
  depositAmount?: number; // 按金授權(原幣，不計入總額)
}

export interface HotelCostResult {
  valid: boolean;
  rooms: number;
  nights: number;
  guests: number;
  taxBaseMode: TaxBaseMode;
  serviceIncluded: boolean;
  taxIncluded: boolean;
  fixedFeeUnit: FixedFeeUnit;
  baseSubtotal: number; // 全部房淨房費
  serviceFeeTotal: number; // 全部房服務費
  taxBaseAmount: number; // 計稅基準金額
  taxTotal: number; // 全部房百分比稅項
  fixedFeeTotal: number; // 全部房固定附加費/城市稅
  grandTotal: number; // 全部房原幣總額
  perRoomTotal: number; // 每房原幣總額
  avgPerNight: number; // 全部房平均每晚
  avgPerRoomPerNight: number; // 每房平均每晚
  extraTotal: number; // 額外稅費及附加費總額
  // HKD conversion (only when fxRate > 0 and currency isn't blank/same-as-HKD)
  hasFxConversion: boolean;
  currencyCode: string;
  fxRate: number;
  cardFeePercent: number;
  hkdBeforeCardFee: number | null;
  cardFeeHkd: number | null;
  grandTotalHkd: number | null;
  perRoomTotalHkd: number | null;
  // Cancellation penalty (original currency)
  cancelPenaltyAmount: number;
  cancelPenaltyHkd: number | null;
  // Payment split (original currency, deposit is separate)
  prepaidAmount: number;
  payAtHotelAmount: number;
  prepaidExceedsTotal: boolean;
  depositAmount: number;
  taxFormulaText: string;
}

function nonNeg(v: number | undefined): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * 將 YYYY-MM-DD 轉為香港英式日期 D/M/YYYY
 */
export function formatUkDate(iso: string): string {
  const m = iso.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return iso.trim();
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return iso.trim();
  return `${d}/${mo}/${y}`;
}

export function formatMoney(amount: number, prefix: string): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-HK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${prefix}${formatted}` : `${prefix}${formatted}`;
}

export function formatOrigCurrency(amount: number, code: string): string {
  const clean = code.trim().toUpperCase();
  if (!clean || clean === 'HKD' || clean === 'HK$') {
    return formatMoney(amount, 'HK$');
  }
  const decimals = clean === 'JPY' || clean === 'KRW' || clean === 'TWD' ? 0 : 2;
  const formatted = Math.abs(amount).toLocaleString('en-HK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-${clean} ${formatted}` : `${clean} ${formatted}`;
}

export function getFixedFeeUnitLabel(unit: FixedFeeUnit): string {
  if (unit === 'per_person_night') return '每人每晚';
  if (unit === 'per_room_stay') return '每房每程';
  return '每房每晚';
}

export function getTaxBaseFormulaText(
  mode: TaxBaseMode,
  serviceIncluded: boolean,
  taxIncluded: boolean,
): string {
  if (taxIncluded && serviceIncluded) {
    return '房價已包服務費及稅項，唔再重複加收%(只加上未包之固定地方稅/附加費)。';
  }
  if (taxIncluded) {
    return '房價已包稅項，唔再加收百分比稅(服務費如未包則照計，固定費另加)。';
  }
  if (serviceIncluded || mode === 'room_only') {
    return '計稅基準=淨房費(只按房費計稅；固定地方稅/附加費唔再額外計稅)。';
  }
  return '計稅基準=淨房費+服務費(房費加服務費計稅；固定地方稅/附加費唔再額外計稅)。';
}

/**
 * 酒店住宿連稅與服務費計數機
 * 以毫子(cents)整數計算，避開JS浮點數誤差
 * 注意：只計實付總額(每房/全部房)，唔做每人分攤。
 */
export function calcHotelCost(input: HotelCostInput): HotelCostResult {
  const rate = nonNeg(input.baseRatePerNight);
  const nights =
    typeof input.nights === 'number' && Number.isFinite(input.nights) && input.nights >= 1
      ? Math.floor(input.nights)
      : 0;
  const rooms =
    typeof input.rooms === 'number' && Number.isFinite(input.rooms) && input.rooms >= 1
      ? Math.floor(input.rooms)
      : input.rooms === undefined
        ? 1
        : 0;
  const guests =
    typeof input.guests === 'number' && Number.isFinite(input.guests) && input.guests >= 1
      ? Math.floor(input.guests)
      : 2;

  const serviceIncluded = Boolean(input.serviceIncluded);
  const taxIncluded = Boolean(input.taxIncluded);
  const taxBaseMode: TaxBaseMode =
    input.taxBaseMode === 'room_only' ? 'room_only' : 'room_plus_service';
  const fixedFeeUnit: FixedFeeUnit =
    input.fixedFeeUnit === 'per_person_night' || input.fixedFeeUnit === 'per_room_stay'
      ? input.fixedFeeUnit
      : 'per_room_night';

  const servicePct = serviceIncluded ? 0 : nonNeg(input.serviceFeePercent);
  const taxPct = taxIncluded ? 0 : nonNeg(input.taxPercent);
  const rawFixed =
    input.fixedFeeAmount !== undefined ? input.fixedFeeAmount : input.fixedFeePerNight;
  const fixedUnitAmt = nonNeg(rawFixed);

  const currencyCode = (input.currencyCode ?? '').trim().toUpperCase();
  const isHkd = !currencyCode || currencyCode === 'HKD' || currencyCode === 'HK$';
  const fxRate = nonNeg(input.fxRate);
  const cardFeePct = nonNeg(input.cardFeePercent);
  const hasFxConversion = !isHkd && fxRate > 0;

  const taxFormulaText = getTaxBaseFormulaText(taxBaseMode, serviceIncluded, taxIncluded);

  if (rate <= 0 || nights <= 0 || rooms <= 0) {
    return {
      valid: false,
      rooms,
      nights,
      guests,
      taxBaseMode,
      serviceIncluded,
      taxIncluded,
      fixedFeeUnit,
      baseSubtotal: 0,
      serviceFeeTotal: 0,
      taxBaseAmount: 0,
      taxTotal: 0,
      fixedFeeTotal: 0,
      grandTotal: 0,
      perRoomTotal: 0,
      avgPerNight: 0,
      avgPerRoomPerNight: 0,
      extraTotal: 0,
      hasFxConversion,
      currencyCode: isHkd ? 'HKD' : currencyCode,
      fxRate,
      cardFeePercent: cardFeePct,
      hkdBeforeCardFee: null,
      cardFeeHkd: null,
      grandTotalHkd: null,
      perRoomTotalHkd: null,
      cancelPenaltyAmount: 0,
      cancelPenaltyHkd: null,
      prepaidAmount: 0,
      payAtHotelAmount: 0,
      prepaidExceedsTotal: false,
      depositAmount: 0,
      taxFormulaText,
    };
  }

  const rateCents = Math.round(rate * 100);
  const baseCents = rateCents * nights * rooms;
  const serviceCents = serviceIncluded ? 0 : Math.round((baseCents * servicePct) / 100);
  const taxBaseCents =
    taxBaseMode === 'room_only' || serviceIncluded ? baseCents : baseCents + serviceCents;
  const taxCents = taxIncluded ? 0 : Math.round((taxBaseCents * taxPct) / 100);

  const fixedUnitCents = Math.round(fixedUnitAmt * 100);
  let fixedCents = 0;
  if (fixedFeeUnit === 'per_room_night') {
    fixedCents = fixedUnitCents * rooms * nights;
  } else if (fixedFeeUnit === 'per_person_night') {
    fixedCents = fixedUnitCents * guests * nights;
  } else {
    fixedCents = fixedUnitCents * rooms;
  }

  const grandCents = baseCents + serviceCents + taxCents + fixedCents;
  const extraCents = grandCents - baseCents;
  const grandTotal = round2(grandCents / 100);
  const perRoomTotal = round2(grandCents / 100 / rooms);
  const avgPerNight = round2(grandCents / 100 / nights);
  const avgPerRoomPerNight = round2(grandCents / 100 / nights / rooms);

  // HKD conversion
  let hkdBeforeCardFee: number | null = null;
  let cardFeeHkd: number | null = null;
  let grandTotalHkd: number | null = null;
  let perRoomTotalHkd: number | null = null;

  if (isHkd) {
    hkdBeforeCardFee = grandTotal;
    cardFeeHkd = 0;
    grandTotalHkd = grandTotal;
    perRoomTotalHkd = perRoomTotal;
  } else if (fxRate > 0) {
    const beforeCents = Math.round(grandTotal * fxRate * 100);
    const feeCents = Math.round((beforeCents * cardFeePct) / 100);
    hkdBeforeCardFee = round2(beforeCents / 100);
    cardFeeHkd = round2(feeCents / 100);
    grandTotalHkd = round2((beforeCents + feeCents) / 100);
    perRoomTotalHkd = round2(grandTotalHkd / rooms);
  }

  // Cancellation penalty
  const cancelPenaltyType: CancelPenaltyType =
    input.cancelPenaltyType === 'percent' ? 'percent' : 'first_night';
  const cancelPenaltyPct =
    input.cancelPenaltyPercent !== undefined ? nonNeg(input.cancelPenaltyPercent) : 100;

  let cancelPenaltyAmount = 0;
  if (cancelPenaltyType === 'first_night') {
    // First night across all rooms including proportional service/tax + 1 night fixed fee if per-night
    const oneNightBase = rateCents * rooms;
    const oneNightSvc = serviceIncluded ? 0 : Math.round((oneNightBase * servicePct) / 100);
    const oneNightTaxBase =
      taxBaseMode === 'room_only' || serviceIncluded ? oneNightBase : oneNightBase + oneNightSvc;
    const oneNightTax = taxIncluded ? 0 : Math.round((oneNightTaxBase * taxPct) / 100);
    let oneNightFixed = 0;
    if (fixedFeeUnit === 'per_room_night') oneNightFixed = fixedUnitCents * rooms;
    else if (fixedFeeUnit === 'per_person_night') oneNightFixed = fixedUnitCents * guests;
    cancelPenaltyAmount = round2((oneNightBase + oneNightSvc + oneNightTax + oneNightFixed) / 100);
  } else {
    cancelPenaltyAmount = round2((grandCents * Math.min(cancelPenaltyPct, 100)) / 10000);
  }

  const cancelPenaltyHkd = isHkd
    ? cancelPenaltyAmount
    : fxRate > 0
      ? round2(cancelPenaltyAmount * fxRate * (1 + cardFeePct / 100))
      : null;

  // Payment split (deposit is refundable authorization, NOT added to grandTotal)
  const prepaidAmount = round2(nonNeg(input.prepaidAmount));
  const prepaidExceedsTotal = prepaidAmount > grandTotal + 0.001;
  const payAtHotelAmount = round2(Math.max(0, grandTotal - prepaidAmount));
  const depositAmount = round2(nonNeg(input.depositAmount));

  return {
    valid: true,
    rooms,
    nights,
    guests,
    taxBaseMode,
    serviceIncluded,
    taxIncluded,
    fixedFeeUnit,
    baseSubtotal: round2(baseCents / 100),
    serviceFeeTotal: round2(serviceCents / 100),
    taxBaseAmount: round2(taxBaseCents / 100),
    taxTotal: round2(taxCents / 100),
    fixedFeeTotal: round2(fixedCents / 100),
    grandTotal,
    perRoomTotal,
    avgPerNight,
    avgPerRoomPerNight,
    extraTotal: round2(extraCents / 100),
    hasFxConversion,
    currencyCode: isHkd ? 'HKD' : currencyCode,
    fxRate,
    cardFeePercent: cardFeePct,
    hkdBeforeCardFee,
    cardFeeHkd,
    grandTotalHkd,
    perRoomTotalHkd,
    cancelPenaltyAmount,
    cancelPenaltyHkd,
    prepaidAmount,
    payAtHotelAmount,
    prepaidExceedsTotal,
    depositAmount,
    taxFormulaText,
  };
}
