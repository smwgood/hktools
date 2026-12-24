export interface BuffetItem {
  id: string;
  name: string;
  unitPrice: number; // 每份估算價值(HKD)
  qty: number; // 每人預計食用份數
}

export interface BuffetCalcInput {
  pricePerPerson: number; // 自助餐每位價錢(HKD)
  people: number; // 人數
  items: BuffetItem[];
}

export interface BuffetCalcResult {
  valid: boolean;
  totalBill: number;
  totalEstimatedValue: number;
  valuePerPerson: number;
  gapPerPerson: number; // 正數代表回本仲有賺;負數代表未回本
  progressPercent: number; // 回本進度%
  isBreakEven: boolean;
}

export const DEFAULT_BUFFET_ITEMS: BuffetItem[] = [
  { id: 'oyster', name: '生蠔(隻)', unitPrice: 28, qty: 6 },
  { id: 'sashimi', name: '三文魚/吞拿魚刺身(份)', unitPrice: 45, qty: 2 },
  { id: 'crab', name: '長腳蟹腳(份)', unitPrice: 70, qty: 2 },
  { id: 'steak', name: '燒牛肉/羊架(件)', unitPrice: 65, qty: 1 },
  { id: 'dessert', name: '甜品/雪糕(份)', unitPrice: 35, qty: 2 },
];

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcBuffet(input: BuffetCalcInput): BuffetCalcResult {
  const pricePerPerson = nonNeg(input.pricePerPerson);
  const people = Number.isFinite(input.people) && input.people >= 1 ? Math.floor(input.people) : 1;

  if (pricePerPerson <= 0) {
    return {
      valid: false,
      totalBill: 0,
      totalEstimatedValue: 0,
      valuePerPerson: 0,
      gapPerPerson: 0,
      progressPercent: 0,
      isBreakEven: false,
    };
  }

  const priceCents = Math.round(pricePerPerson * 100);
  const valuePerPersonCents = (input.items || []).reduce((sum, item) => {
    const up = Math.round(nonNeg(item.unitPrice) * 100);
    const q = nonNeg(item.qty);
    return sum + Math.round(up * q);
  }, 0);

  const gapCents = valuePerPersonCents - priceCents;
  const progressPercent = Math.round((valuePerPersonCents / priceCents) * 1000) / 10;

  return {
    valid: true,
    totalBill: round2((priceCents * people) / 100),
    totalEstimatedValue: round2((valuePerPersonCents * people) / 100),
    valuePerPerson: round2(valuePerPersonCents / 100),
    gapPerPerson: round2(gapCents / 100),
    progressPercent,
    isBreakEven: valuePerPersonCents >= priceCents,
  };
}
