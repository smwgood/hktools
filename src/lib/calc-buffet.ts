export interface BuffetItem {
  id: string;
  name: string;
  qty: number; // 碟/件數
  unitValue: number; // 每碟/件自訂估值($)
}

export interface BuffetInput {
  pricePerPerson: number; // 每位基本價錢($)
  serviceChargePercent: number; // 服務費(%)，例:10=加一，0=免加一
  people: number; // 人數(預設1)
  items: BuffetItem[];
}

export interface BuffetResult {
  valid: boolean;
  people: number;
  pricePerPerson: number;
  serviceChargePercent: number;
  perPersonTotal: number; // 每位連加一總價
  totalBill: number; // 全檯連加一總價
  totalItems: number; // 總碟/件數
  totalValue: number; // 總估值
  progressPercent: number; // 回本進度(%)
  diff: number; // totalValue - totalBill (>0已回本超額，<0尚差)
  shortfall: number; // 尚差幾多(>=0)
  avgCostPerItem: number; // 每碟/件平均成本(totalBill / totalItems)
  isBreakEven: boolean;
}

export interface BuffetPreset {
  id: 'all_you_can_eat' | 'hotel_buffet';
  label: string;
  pricePerPerson: number;
  serviceChargePercent: number;
  items: Array<{ name: string; qty: number; unitValue: number }>;
}

/**
 * 通用例子預設(非任何餐廳實價或餐牌，全部數值用家可改)
 */
export const BUFFET_PRESETS: BuffetPreset[] = [
  {
    id: 'all_you_can_eat',
    label: '放題(刺身/壽司/燒肉)',
    pricePerPerson: 298,
    serviceChargePercent: 10,
    items: [
      { name: '刺身', qty: 3, unitValue: 45 },
      { name: '壽司', qty: 6, unitValue: 18 },
      { name: '燒肉/炸物', qty: 3, unitValue: 35 },
    ],
  },
  {
    id: 'hotel_buffet',
    label: '酒店自助餐(海鮮/甜品)',
    pricePerPerson: 580,
    serviceChargePercent: 10,
    items: [
      { name: '海鮮冷盤', qty: 2, unitValue: 140 },
      { name: '熱葷/鐵板', qty: 2, unitValue: 95 },
      { name: '甜品/雪糕', qty: 3, unitValue: 45 },
    ],
  },
];

function nonNeg(v: number | undefined): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcBuffet(input: BuffetInput): BuffetResult {
  const pricePerPerson = nonNeg(input.pricePerPerson);
  const servicePct = nonNeg(input.serviceChargePercent);
  const people =
    typeof input.people === 'number' && Number.isFinite(input.people) && input.people >= 1
      ? Math.floor(input.people)
      : 1;

  if (pricePerPerson <= 0) {
    return {
      valid: false,
      people,
      pricePerPerson: 0,
      serviceChargePercent: servicePct,
      perPersonTotal: 0,
      totalBill: 0,
      totalItems: 0,
      totalValue: 0,
      progressPercent: 0,
      diff: 0,
      shortfall: 0,
      avgCostPerItem: 0,
      isBreakEven: false,
    };
  }

  const perPersonCents = Math.round(pricePerPerson * (1 + servicePct / 100) * 100);
  const totalBillCents = perPersonCents * people;
  const totalBill = round2(totalBillCents / 100);
  const perPersonTotal = round2(perPersonCents / 100);

  let totalItems = 0;
  let totalValueCents = 0;
  for (const item of input.items || []) {
    const q = Math.floor(nonNeg(item.qty));
    const v = nonNeg(item.unitValue);
    if (q > 0 && v > 0) {
      totalItems += q;
      totalValueCents += Math.round(q * v * 100);
    }
  }

  const totalValue = round2(totalValueCents / 100);
  const diffCents = totalValueCents - totalBillCents;
  const diff = round2(diffCents / 100);
  const shortfall = diffCents < 0 ? round2(Math.abs(diffCents) / 100) : 0;
  const progressPercent = totalBillCents > 0 ? round2((totalValueCents / totalBillCents) * 100) : 0;
  const avgCostPerItem = totalItems > 0 ? round2(totalBill / totalItems) : 0;

  return {
    valid: true,
    people,
    pricePerPerson: round2(pricePerPerson),
    serviceChargePercent: servicePct,
    perPersonTotal,
    totalBill,
    totalItems,
    totalValue,
    progressPercent,
    diff,
    shortfall,
    avgCostPerItem,
    isBreakEven: diffCents >= 0,
  };
}
