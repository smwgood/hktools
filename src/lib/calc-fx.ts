export type CurrencyCode =
  | 'HKD'
  | 'JPY'
  | 'TWD'
  | 'THB'
  | 'KRW'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AUD'
  | 'SGD';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  defaultRateToHkd: number; // 1單位外幣兌幾多HKD
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'HKD', name: '港元', defaultRateToHkd: 1 },
  { code: 'JPY', name: '日圓', defaultRateToHkd: 0.052 },
  { code: 'TWD', name: '新台幣', defaultRateToHkd: 0.24 },
  { code: 'THB', name: '泰銖', defaultRateToHkd: 0.22 },
  { code: 'KRW', name: '韓圜', defaultRateToHkd: 0.0057 },
  { code: 'USD', name: '美元', defaultRateToHkd: 7.78 },
  { code: 'EUR', name: '歐元', defaultRateToHkd: 8.42 },
  { code: 'GBP', name: '英鎊', defaultRateToHkd: 9.85 },
  { code: 'AUD', name: '澳元', defaultRateToHkd: 5.05 },
  { code: 'SGD', name: '新加坡元', defaultRateToHkd: 5.82 },
];

export const DEFAULT_RATES_TO_HKD: Record<CurrencyCode, number> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.defaultRateToHkd])
) as Record<CurrencyCode, number>;

export interface FxLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface FxCheckoutInput {
  items: FxLineItem[];
  rateToHkd: number; // 1外幣兌HKD
  discountPercent: number; // 折扣%(例如10代表九折/減10%)
  cardFeePercent: number; // 信用卡手續費%(例如1.95)
}

export interface FxCheckoutResult {
  valid: boolean;
  itemCount: number;
  subtotalForeign: number;
  discountForeign: number;
  afterDiscountForeign: number;
  totalHkdBeforeFee: number;
  feeHkd: number;
  totalHkd: number;
  avgHkdPerItem: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function convertCurrency(
  amount: number,
  fromRateToHkd: number,
  toRateToHkd: number
): number {
  const safeAmt = nonNeg(amount);
  const fRate = nonNeg(fromRateToHkd);
  const tRate = nonNeg(toRateToHkd);
  if (safeAmt === 0 || fRate === 0 || tRate === 0) return 0;
  return round2((safeAmt * fRate) / tRate);
}

export function calcFxCheckout(input: FxCheckoutInput): FxCheckoutResult {
  const rate = nonNeg(input.rateToHkd);
  const discountPct = Math.min(100, nonNeg(input.discountPercent));
  const feePct = nonNeg(input.cardFeePercent);

  const validItems = (input.items || []).filter(
    (item) => Number.isFinite(item.amount) && item.amount > 0
  );
  const itemCount = validItems.length;
  const subtotalForeignRaw = validItems.reduce((sum, item) => sum + item.amount, 0);

  if (rate === 0 || itemCount === 0) {
    return {
      valid: false,
      itemCount,
      subtotalForeign: round2(subtotalForeignRaw),
      discountForeign: 0,
      afterDiscountForeign: round2(subtotalForeignRaw),
      totalHkdBeforeFee: 0,
      feeHkd: 0,
      totalHkd: 0,
      avgHkdPerItem: 0,
    };
  }

  const discountForeignRaw = (subtotalForeignRaw * discountPct) / 100;
  const afterDiscountRaw = Math.max(0, subtotalForeignRaw - discountForeignRaw);

  const beforeFeeCents = Math.round(afterDiscountRaw * rate * 100);
  const feeCents = Math.round((beforeFeeCents * feePct) / 100);
  const totalCents = beforeFeeCents + feeCents;
  const avgHkdPerItem = round2(totalCents / 100 / itemCount);

  return {
    valid: true,
    itemCount,
    subtotalForeign: round2(subtotalForeignRaw),
    discountForeign: round2(discountForeignRaw),
    afterDiscountForeign: round2(afterDiscountRaw),
    totalHkdBeforeFee: round2(beforeFeeCents / 100),
    feeHkd: round2(feeCents / 100),
    totalHkd: round2(totalCents / 100),
    avgHkdPerItem,
  };
}
