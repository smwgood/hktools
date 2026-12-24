export type ShippingCurrency = 'foreign' | 'hkd';

export interface FxShoppingInput {
  itemPriceForeign: number; // 貨品外幣價錢
  fxRate: number; // 1 外幣兌幾多港元（例：日圓 0.052、美元 7.78）
  shippingCost: number; // 運費金額
  shippingCurrency: ShippingCurrency; // 運費幣別
  cardFeePercent: number; // 信用卡外幣手續費（%，預設 1.95）
  localPriceHkd: number; // 本地參考售價（HKD，0 代表唔比較）
}

export interface FxShoppingResult {
  valid: boolean;
  itemHkd: number;
  shippingHkd: number;
  feeHkd: number;
  totalHkd: number;
  hasLocalCompare: boolean;
  savingsHkd: number; // 正數代表網購平過本地
  savingsPercent: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * 網購／外幣折算實付計數機
 * 以毫子（cents）整數運算，避免 JS 浮點數誤差
 */
export function calcFxShopping(input: FxShoppingInput): FxShoppingResult {
  const itemForeign = nonNeg(input.itemPriceForeign);
  const fxRate = nonNeg(input.fxRate);
  const shippingRaw = nonNeg(input.shippingCost);
  const feePct = nonNeg(input.cardFeePercent);
  const localPrice = nonNeg(input.localPriceHkd);

  if (itemForeign === 0 || fxRate === 0) {
    return {
      valid: false,
      itemHkd: 0,
      shippingHkd: 0,
      feeHkd: 0,
      totalHkd: 0,
      hasLocalCompare: false,
      savingsHkd: 0,
      savingsPercent: 0,
    };
  }

  const itemHkdCents = Math.round(itemForeign * fxRate * 100);
  const shippingHkdCents =
    input.shippingCurrency === 'foreign'
      ? Math.round(shippingRaw * fxRate * 100)
      : Math.round(shippingRaw * 100);

  // 手續費一般按外幣簽帳（貨價＋外幣運費）收取
  const fxBaseCents =
    input.shippingCurrency === 'foreign' ? itemHkdCents + shippingHkdCents : itemHkdCents;
  const feeHkdCents = Math.round((fxBaseCents * feePct) / 100);
  const totalHkdCents = itemHkdCents + shippingHkdCents + feeHkdCents;

  const hasLocalCompare = localPrice > 0;
  const localCents = Math.round(localPrice * 100);
  const savingsCents = hasLocalCompare ? localCents - totalHkdCents : 0;
  const savingsPercent =
    hasLocalCompare && localCents > 0
      ? Math.round((savingsCents / localCents) * 1000) / 10
      : 0;

  return {
    valid: true,
    itemHkd: round2(itemHkdCents / 100),
    shippingHkd: round2(shippingHkdCents / 100),
    feeHkd: round2(feeHkdCents / 100),
    totalHkd: round2(totalHkdCents / 100),
    hasLocalCompare,
    savingsHkd: round2(savingsCents / 100),
    savingsPercent,
  };
}
