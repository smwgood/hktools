export type StackStepKey = 'threshold' | 'fold' | 'coupon';
export type StackOrderPreset =
  | 'threshold_fold_coupon'
  | 'fold_threshold_coupon'
  | 'coupon_fold_threshold'
  | 'custom';
export type ThresholdBase = 'original' | 'after_member' | 'after_fold' | 'after_coupon';
export type MultiBuyMode = 'none' | 'buy_x_get_y' | 'second_item' | 'mix_lowest_free';

export interface DiscountStackInput {
  originalPrice: number; // 原價(或單件價)
  thresholdAmount: number; // 滿額門檻(例:滿500)
  thresholdOff: number; // 滿額減金額(例:減50)
  stackThreshold: boolean; // 按門檻倍數重複減(例:滿1000減100)
  discount1Fold: number; // 第1層折數(例:85=八五折，8.5亦代表八五折)
  discount2Fold: number; // 第2層折數
  discount3Fold: number; // 第3層折數
  couponOff: number; // 額外現金券減免(或主要商品券)
  // v2 optional extensions (backward-compatible)
  orderPreset?: StackOrderPreset;
  customOrder?: [StackStepKey, StackStepKey, StackStepKey];
  thresholdBase?: ThresholdBase;
  tieredRules?: string; // 例: "500:50,1000:120"
  // Member pricing
  useMemberPrice?: boolean;
  memberPrice?: number;
  memberExtraFold?: number;
  pointsCashOff?: number; // 積分抵扣現金價值(用家填)
  // Multi-buy promo
  multiBuyMode?: MultiBuyMode;
  quantity?: number;
  buyX?: number;
  freeY?: number;
  secondItemFold?: number; // 例:50=半價
  mixPrices?: string; // 逗號分隔價格，例:"100,80,60"
  mixGroupSize?: number; // 每N件送最低價1件(預設3)
  // Coupons
  couponPctOff?: number; // 百分比券(%)，例:10=減10%
  extraCoupons?: string; // 多張現金券，例:"50,20"
  couponMinSpend?: number; // 現金券最低消費
  // Shipping
  shippingFee?: number;
  freeShippingThreshold?: number;
  shippingCouponOff?: number; // 運費券(與商品券分開)
  // Rebate (NEVER deducted from checkout finalPrice!)
  rebateRatePercent?: number;
  rebateCap?: number;
  rebateMinSpend?: number;
}

export interface CalcStepTrace {
  label: string;
  base: number;
  delta: number;
  after: number;
  note?: string;
}

export interface DiscountStackResult {
  valid: boolean;
  grossSubtotal: number; // 折前總原價(含多件)
  memberBasePrice: number; // 套用會員價後金額
  quantity: number;
  avgPerItem: number; // 每件平均實付價(商品)
  multiBuyDeduction: number;
  thresholdDeduction: number;
  foldDeduction: number;
  couponDeduction: number;
  pointsDeduction: number;
  couponUnusedAmount: number; // 券額未用盡(一般唔找續)
  couponMinSpendNotMet: boolean;
  thresholdShortfall: number; // 尚差幾多達滿減門檻(>0時未達)
  shippingBeforeCoupon: number;
  shippingPayable: number;
  freeShippingShortfall: number; // 尚差幾多免運(>0時未達)
  goodsFinalPrice: number; // 商品折實(不含運費)
  finalPrice: number; // 收銀實付(含運費，絕對唔扣回贈!)
  savedAmount: number;
  savedPercent: number;
  effectiveFold: number; // 等效幾多折(例:7.2)
  // Rebate strictly separate from finalPrice
  rebateEligible: boolean;
  estimatedRebate: number;
  rebateShortfall: number;
  netCostAfterRebate: number; // 回贈後淨成本 = finalPrice - estimatedRebate
  appliedOrder: StackStepKey[];
  orderLabel: string;
  thresholdBaseLabel: string;
  traces: CalcStepTrace[];
}

function nonNeg(v: number | undefined): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function foldToMultiplier(fold: number | undefined): number {
  if (typeof fold !== 'number' || !Number.isFinite(fold) || fold <= 0 || fold >= 100) return 1;
  // 支援輸入8.5代表85折，或輸入85代表85折
  const normalized = fold <= 10 ? fold * 10 : fold;
  return normalized / 100;
}

function parseNumberList(raw?: string): number[] {
  if (!raw) return [];
  return raw
    .split(/[,，\s]+/)
    .map((s) => parseFloat(s))
    .filter((n) => Number.isFinite(n) && n > 0);
}

function parseTieredRules(raw?: string): Array<{ min: number; off: number }> {
  if (!raw) return [];
  return raw
    .split(/[,，;]+/)
    .map((pair) => {
      const [m, o] = pair.split(/[:：]/).map((s) => parseFloat(s.trim()));
      return { min: m, off: o };
    })
    .filter((r) => Number.isFinite(r.min) && r.min > 0 && Number.isFinite(r.off) && r.off > 0)
    .sort((a, b) => b.min - a.min);
}

export function resolveOrder(
  preset?: StackOrderPreset,
  custom?: [StackStepKey, StackStepKey, StackStepKey],
): StackStepKey[] {
  if (preset === 'fold_threshold_coupon') return ['fold', 'threshold', 'coupon'];
  if (preset === 'coupon_fold_threshold') return ['coupon', 'fold', 'threshold'];
  if (preset === 'custom' && custom && new Set(custom).size === 3) return [...custom];
  return ['threshold', 'fold', 'coupon'];
}

export function getStepLabel(k: StackStepKey): string {
  if (k === 'threshold') return '滿減';
  if (k === 'fold') return '折數';
  return '用券';
}

export function getThresholdBaseLabel(base: ThresholdBase): string {
  if (base === 'after_member') return '會員價後';
  if (base === 'after_fold') return '折後';
  if (base === 'after_coupon') return '用券後';
  return '原價';
}

export function calcDiscountStack(input: DiscountStackInput): DiscountStackResult {
  const unitOriginal = nonNeg(input.originalPrice);
  const multiBuyMode: MultiBuyMode = input.multiBuyMode ?? 'none';
  const qty =
    typeof input.quantity === 'number' && Number.isFinite(input.quantity) && input.quantity >= 1
      ? Math.floor(input.quantity)
      : 1;

  const mixPrices = multiBuyMode === 'mix_lowest_free' ? parseNumberList(input.mixPrices) : [];
  const hasMix = multiBuyMode === 'mix_lowest_free' && mixPrices.length > 0;

  if (!hasMix && unitOriginal <= 0) {
    return {
      valid: false,
      grossSubtotal: 0,
      memberBasePrice: 0,
      quantity: qty,
      avgPerItem: 0,
      multiBuyDeduction: 0,
      thresholdDeduction: 0,
      foldDeduction: 0,
      couponDeduction: 0,
      pointsDeduction: 0,
      couponUnusedAmount: 0,
      couponMinSpendNotMet: false,
      thresholdShortfall: 0,
      shippingBeforeCoupon: 0,
      shippingPayable: 0,
      freeShippingShortfall: 0,
      goodsFinalPrice: 0,
      finalPrice: 0,
      savedAmount: 0,
      savedPercent: 0,
      effectiveFold: 10,
      rebateEligible: false,
      estimatedRebate: 0,
      rebateShortfall: 0,
      netCostAfterRebate: 0,
      appliedOrder: resolveOrder(input.orderPreset, input.customOrder),
      orderLabel: '',
      thresholdBaseLabel: getThresholdBaseLabel(input.thresholdBase ?? 'original'),
      traces: [],
    };
  }

  const order = resolveOrder(input.orderPreset, input.customOrder);
  const thresholdBase: ThresholdBase = input.thresholdBase ?? 'original';
  const traces: CalcStepTrace[] = [];

  // 1) Gross subtotal & multi-buy promo
  let grossSubtotal = hasMix
    ? mixPrices.reduce((a, b) => a + b, 0)
    : unitOriginal * qty;
  let effectiveQty = hasMix ? mixPrices.length : qty;
  let multiBuyDeduction = 0;

  if (multiBuyMode === 'buy_x_get_y') {
    const x = Math.max(1, Math.floor(nonNeg(input.buyX) || 1));
    const y = Math.floor(nonNeg(input.freeY) || 1);
    const groupSize = x + y;
    const freeCount = Math.floor(effectiveQty / groupSize) * y;
    multiBuyDeduction = round2(freeCount * unitOriginal);
    traces.push({
      label: `買${x}送${y}(共${effectiveQty}件，免${freeCount}件)`,
      base: round2(grossSubtotal),
      delta: -multiBuyDeduction,
      after: round2(Math.max(0, grossSubtotal - multiBuyDeduction)),
    });
  } else if (multiBuyMode === 'second_item') {
    const pairs = Math.floor(effectiveQty / 2);
    const secondMult = foldToMultiplier(input.secondItemFold ?? 50);
    multiBuyDeduction = round2(pairs * unitOriginal * (1 - secondMult));
    traces.push({
      label: `第二件折扣(${pairs}對第二件按${round2(secondMult * 10)}折)`,
      base: round2(grossSubtotal),
      delta: -multiBuyDeduction,
      after: round2(Math.max(0, grossSubtotal - multiBuyDeduction)),
    });
  } else if (hasMix) {
    const groupSize = Math.max(2, Math.floor(nonNeg(input.mixGroupSize) || 3));
    const sorted = [...mixPrices].sort((a, b) => a - b);
    const freeCount = Math.floor(sorted.length / groupSize);
    multiBuyDeduction = round2(sorted.slice(0, freeCount).reduce((a, b) => a + b, 0));
    traces.push({
      label: `混搭每${groupSize}件最低價免費(免${freeCount}件)`,
      base: round2(grossSubtotal),
      delta: -multiBuyDeduction,
      after: round2(Math.max(0, grossSubtotal - multiBuyDeduction)),
    });
  }

  let current = Math.max(0, grossSubtotal - multiBuyDeduction);

  // 2) Member price switch
  let memberBasePrice = current;
  if (input.useMemberPrice && nonNeg(input.memberPrice) > 0 && !hasMix) {
    const memGross = nonNeg(input.memberPrice) * effectiveQty;
    const memAfterMulti = Math.max(0, memGross - multiBuyDeduction);
    traces.push({
      label: '會員價取代正價',
      base: round2(current),
      delta: round2(memAfterMulti - current),
      after: round2(memAfterMulti),
    });
    current = memAfterMulti;
    memberBasePrice = memAfterMulti;
  }

  // Snapshot bases for threshold check
  const foldMult =
    foldToMultiplier(input.discount1Fold) *
    foldToMultiplier(input.discount2Fold) *
    foldToMultiplier(input.discount3Fold) *
    (input.useMemberPrice ? foldToMultiplier(input.memberExtraFold) : 1);

  const afterFoldPreview = current * foldMult;
  const fixedCouponTotal =
    nonNeg(input.couponOff) + parseNumberList(input.extraCoupons).reduce((a, b) => a + b, 0);
  const pctCouponRate = Math.min(100, nonNeg(input.couponPctOff)) / 100;
  const afterCouponPreview = Math.max(0, current * (1 - pctCouponRate) - fixedCouponTotal);

  let thresholdDeduction = 0;
  let foldDeduction = 0;
  let couponDeduction = 0;
  let couponUnusedAmount = 0;
  let couponMinSpendNotMet = false;
  let thresholdShortfall = 0;

  const tiered = parseTieredRules(input.tieredRules);
  const singleThreshold = nonNeg(input.thresholdAmount);
  const singleOff = nonNeg(input.thresholdOff);

  const getThresholdBaseAmount = (running: number): number => {
    if (thresholdBase === 'original') return grossSubtotal;
    if (thresholdBase === 'after_member') return memberBasePrice;
    if (thresholdBase === 'after_fold') return running === current ? afterFoldPreview : running;
    if (thresholdBase === 'after_coupon') return running === current ? afterCouponPreview : running;
    return running;
  };

  for (const step of order) {
    if (step === 'threshold') {
      const baseVal = getThresholdBaseAmount(current);
      if (tiered.length > 0) {
        const hit = tiered.find((r) => baseVal >= r.min);
        if (hit) {
          const ded = Math.min(current, hit.off);
          traces.push({
            label: `階梯滿減(基數${getThresholdBaseLabel(thresholdBase)}$${round2(baseVal)}達滿$${hit.min}減$${hit.off})`,
            base: round2(current),
            delta: -round2(ded),
            after: round2(current - ded),
          });
          thresholdDeduction = round2(ded);
          current = Math.max(0, current - ded);
        } else {
          const lowest = tiered[tiered.length - 1];
          thresholdShortfall = round2(Math.max(0, lowest.min - baseVal));
        }
      } else if (singleThreshold > 0 && singleOff > 0) {
        if (baseVal >= singleThreshold) {
          const times = input.stackThreshold ? Math.floor(baseVal / singleThreshold) : 1;
          const rawOff = times * singleOff;
          const ded = Math.min(current, rawOff);
          traces.push({
            label: `滿$${singleThreshold}減$${singleOff}(${times}次，基數${getThresholdBaseLabel(thresholdBase)}$${round2(baseVal)})`,
            base: round2(current),
            delta: -round2(rawOff),
            after: round2(Math.max(0, current - rawOff)),
          });
          thresholdDeduction = round2(rawOff);
          current = Math.max(0, current - ded);
        } else {
          thresholdShortfall = round2(Math.max(0, singleThreshold - baseVal));
        }
      }
    } else if (step === 'fold') {
      if (foldMult < 1) {
        const next = current * foldMult;
        const ded = current - next;
        traces.push({
          label: `疊加折數(等效乘${round2(foldMult * 100)}%)`,
          base: round2(current),
          delta: -round2(ded),
          after: round2(next),
        });
        foldDeduction = round2(ded);
        current = next;
      }
    } else if (step === 'coupon') {
      const couponMin = nonNeg(input.couponMinSpend);
      if (fixedCouponTotal > 0 || pctCouponRate > 0) {
        if (couponMin > 0 && current < couponMin) {
          couponMinSpendNotMet = true;
        } else {
          const beforeCoupon = current;
          let afterPct = current * (1 - pctCouponRate);
          const pctDed = current - afterPct;
          const appliedFixed = Math.min(afterPct, fixedCouponTotal);
          couponUnusedAmount = round2(Math.max(0, fixedCouponTotal - afterPct));
          const totalCoup = pctDed + appliedFixed;
          traces.push({
            label: '商品券/百分比券',
            base: round2(beforeCoupon),
            delta: -round2(totalCoup),
            after: round2(Math.max(0, afterPct - appliedFixed)),
            note: couponUnusedAmount > 0 ? `券額未用盡$${couponUnusedAmount}(唔找續)` : undefined,
          });
          couponDeduction = round2(totalCoup);
          current = Math.max(0, afterPct - appliedFixed);
        }
      }
    }
  }

  // Points cash offset
  const pointsRaw = nonNeg(input.pointsCashOff);
  const pointsDeduction = round2(Math.min(current, pointsRaw));
  if (pointsDeduction > 0) {
    traces.push({
      label: '積分抵扣',
      base: round2(current),
      delta: -pointsDeduction,
      after: round2(current - pointsDeduction),
    });
    current = Math.max(0, current - pointsDeduction);
  }

  const goodsFinalPrice = round2(current);

  // Shipping & shipping coupon (separate from goods coupon!)
  const shippingFee = nonNeg(input.shippingFee);
  const freeShipMin = nonNeg(input.freeShippingThreshold);
  let shippingBeforeCoupon = shippingFee;
  let freeShippingShortfall = 0;
  if (freeShipMin > 0) {
    if (goodsFinalPrice >= freeShipMin) {
      shippingBeforeCoupon = 0;
    } else {
      freeShippingShortfall = round2(freeShipMin - goodsFinalPrice);
    }
  }
  const shipCoupon = nonNeg(input.shippingCouponOff);
  const shippingPayable = round2(Math.max(0, shippingBeforeCoupon - shipCoupon));

  // Checkout final payable (NEVER subtract rebate here!)
  const finalPrice = round2(goodsFinalPrice + shippingPayable);
  const savedAmount = round2(Math.max(0, grossSubtotal - goodsFinalPrice));
  const savedPercent = grossSubtotal > 0 ? round2((savedAmount / grossSubtotal) * 100) : 0;
  const effectiveFold = grossSubtotal > 0 ? Math.round((goodsFinalPrice / grossSubtotal) * 100) / 10 : 10;
  const avgPerItem = effectiveQty > 0 ? round2(goodsFinalPrice / effectiveQty) : goodsFinalPrice;

  // Rebate strictly separate
  const rebateRate = nonNeg(input.rebateRatePercent);
  const rebateCap = nonNeg(input.rebateCap);
  const rebateMin = nonNeg(input.rebateMinSpend);
  let rebateEligible = false;
  let estimatedRebate = 0;
  let rebateShortfall = 0;
  if (rebateRate > 0) {
    if (rebateMin > 0 && finalPrice < rebateMin) {
      rebateEligible = false;
      rebateShortfall = round2(rebateMin - finalPrice);
    } else {
      rebateEligible = true;
      const rawRebate = (finalPrice * rebateRate) / 100;
      estimatedRebate = round2(rebateCap > 0 ? Math.min(rawRebate, rebateCap) : rawRebate);
    }
  }
  const netCostAfterRebate = round2(Math.max(0, finalPrice - estimatedRebate));

  return {
    valid: true,
    grossSubtotal: round2(grossSubtotal),
    memberBasePrice: round2(memberBasePrice),
    quantity: effectiveQty,
    avgPerItem,
    multiBuyDeduction,
    thresholdDeduction,
    foldDeduction,
    couponDeduction,
    pointsDeduction,
    couponUnusedAmount,
    couponMinSpendNotMet,
    thresholdShortfall,
    shippingBeforeCoupon: round2(shippingBeforeCoupon),
    shippingPayable,
    freeShippingShortfall,
    goodsFinalPrice,
    finalPrice,
    savedAmount,
    savedPercent,
    effectiveFold,
    rebateEligible,
    estimatedRebate,
    rebateShortfall,
    netCostAfterRebate,
    appliedOrder: order,
    orderLabel: order.map(getStepLabel).join('→'),
    thresholdBaseLabel: getThresholdBaseLabel(thresholdBase),
    traces,
  };
}
