export interface ExpenseItem {
  id: string;
  title: string;
  amount: number; // 港元
}

export interface TripBudgetInput {
  totalBudget: number; // 總預算 (HKD)
  fixedCost: number; // 固定開支如機票住宿 (HKD)
  days: number; // 旅程日數
  hkdToForeignRate: number; // 1 港元兌幾多外幣（0 代表唔換算）
  expenses: ExpenseItem[]; // 額外紀錄嘅使費 (HKD)
}

export interface TripBudgetResult {
  valid: boolean;
  error?: string;
  availableTotal: number; // 可動用總額（扣除固定開支）
  dailyBudget: number; // 每日平均預算
  spentTotal: number; // 已紀錄使費總額
  remainingTotal: number; // 剩餘可動用金額
  dailyBudgetForeign: number; // 每日外幣預算
  remainingForeign: number; // 剩餘外幣金額
  isFixedOverBudget: boolean;
  isOverSpent: boolean;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function calcTripBudget(input: TripBudgetInput): TripBudgetResult {
  const totalBudget = nonNeg(input.totalBudget);
  const fixedCost = nonNeg(input.fixedCost);
  const rawDays = Number.isFinite(input.days) ? Math.floor(input.days) : 0;
  const rate = nonNeg(input.hkdToForeignRate);

  if (rawDays <= 0) {
    return {
      valid: false,
      error: '旅程日數必須大於 0',
      availableTotal: 0,
      dailyBudget: 0,
      spentTotal: 0,
      remainingTotal: 0,
      dailyBudgetForeign: 0,
      remainingForeign: 0,
      isFixedOverBudget: false,
      isOverSpent: false,
    };
  }

  const totalCents = Math.round(totalBudget * 100);
  const fixedCents = Math.round(fixedCost * 100);
  const availableCents = totalCents - fixedCents;

  const spentCents = (input.expenses || []).reduce(
    (sum, item) => sum + Math.round(nonNeg(item.amount) * 100),
    0
  );
  const remainingCents = availableCents - spentCents;

  const availableTotal = availableCents / 100;
  const dailyBudget = round2(availableTotal / rawDays);
  const spentTotal = spentCents / 100;
  const remainingTotal = remainingCents / 100;

  return {
    valid: true,
    availableTotal,
    dailyBudget,
    spentTotal,
    remainingTotal,
    dailyBudgetForeign: rate > 0 ? round2(dailyBudget * rate) : 0,
    remainingForeign: rate > 0 ? round2(remainingTotal * rate) : 0,
    isFixedOverBudget: fixedCents > totalCents,
    isOverSpent: remainingCents < 0,
  };
}
