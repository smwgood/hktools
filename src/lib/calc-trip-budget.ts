export interface TripExpenseItem {
  id: string;
  label: string;
  amountHkd: number;
}

export interface TripBudgetInput {
  totalBudgetHkd: number;
  fixedCostHkd: number;
  days: number;
  hkdToForeignRate: number; // 1 HKD 兌幾多外幣（如 19.2 JPY）
  expenses: TripExpenseItem[];
}

export interface TripBudgetResult {
  valid: boolean;
  isOverFixed: boolean;
  availableHkd: number;
  dailyBudgetHkd: number;
  dailyBudgetForeign: number;
  spentHkd: number;
  remainingHkd: number;
  remainingForeign: number;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function calcTripBudget(input: TripBudgetInput): TripBudgetResult {
  const totalBudget = nonNeg(input.totalBudgetHkd);
  const fixedCost = nonNeg(input.fixedCostHkd);
  const days = Number.isFinite(input.days) && input.days > 0 ? Math.floor(input.days) : 0;
  const rate = nonNeg(input.hkdToForeignRate);

  const spentCents = input.expenses.reduce((sum, item) => {
    const a = nonNeg(item.amountHkd);
    return sum + Math.round(a * 100);
  }, 0);
  const spentHkd = spentCents / 100;

  if (days <= 0) {
    return {
      valid: false,
      isOverFixed: fixedCost > totalBudget,
      availableHkd: round2(totalBudget - fixedCost),
      dailyBudgetHkd: 0,
      dailyBudgetForeign: 0,
      spentHkd,
      remainingHkd: round2(totalBudget - fixedCost - spentHkd),
      remainingForeign: round2((totalBudget - fixedCost - spentHkd) * rate),
    };
  }

  const availableHkd = round2(totalBudget - fixedCost);
  const isOverFixed = fixedCost > totalBudget;
  const dailyBudgetHkd = round2(availableHkd / days);
  const dailyBudgetForeign = round2(dailyBudgetHkd * rate);
  const remainingHkd = round2(availableHkd - spentHkd);
  const remainingForeign = round2(remainingHkd * rate);

  return {
    valid: true,
    isOverFixed,
    availableHkd,
    dailyBudgetHkd,
    dailyBudgetForeign,
    spentHkd,
    remainingHkd,
    remainingForeign,
  };
}
