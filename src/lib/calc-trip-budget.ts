import { buildResultShareText } from './share';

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

export function formatTripHkd(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  return `${safe < 0 ? '-' : ''}HK$${Math.abs(safe).toLocaleString('en-HK', {
    maximumFractionDigits: 2,
  })}`;
}

function getTripBudgetSummaryParts(
  input: TripBudgetInput,
  res: TripBudgetResult
): { title: string; body: string } | null {
  if (!res.valid) return null;
  if (
    !Number.isFinite(input.totalBudget) ||
    !Number.isFinite(input.fixedCost) ||
    !Number.isFinite(input.days) ||
    !Number.isFinite(res.availableTotal) ||
    !Number.isFinite(res.dailyBudget) ||
    !Number.isFinite(res.remainingTotal) ||
    !Number.isFinite(res.spentTotal)
  ) {
    return null;
  }
  const days = Math.floor(input.days);
  if (days <= 0 || input.totalBudget < 0 || input.fixedCost < 0) return null;

  const rate = nonNeg(input.hkdToForeignRate);
  const lines: string[] = [
    `總預算：${formatTripHkd(nonNeg(input.totalBudget))}`,
    `固定開支：${formatTripHkd(nonNeg(input.fixedCost))}`,
    `可動用總額：${formatTripHkd(res.availableTotal)}`,
    `每日平均：${formatTripHkd(res.dailyBudget)}`,
  ];

  if (res.spentTotal > 0) {
    lines.push(`已紀錄使費：${formatTripHkd(res.spentTotal)}`);
    lines.push(`剩餘預算：${formatTripHkd(res.remainingTotal)}`);
  }

  if (rate > 0 && Number.isFinite(res.dailyBudgetForeign)) {
    lines.push(
      `每日外幣：約 ${res.dailyBudgetForeign.toLocaleString('en-HK', {
        maximumFractionDigits: 2,
      })} 外幣`
    );
  }

  return {
    title: `外遊預算(${days}日)`,
    body: lines.join('\n'),
  };
}

export function buildTripBudgetSummary(
  input: TripBudgetInput,
  res: TripBudgetResult
): string {
  const parts = getTripBudgetSummaryParts(input, res);
  if (!parts) return '';
  return `✈️ ${parts.title}\n${parts.body}`;
}

export function buildTripBudgetShareText(
  input: TripBudgetInput,
  res: TripBudgetResult
): string {
  const parts = getTripBudgetSummaryParts(input, res);
  if (!parts) return '';
  return buildResultShareText({
    icon: '✈️',
    title: parts.title,
    resultText: parts.body,
    cta: '你都計吓：',
    slug: 'trip-budget',
    url: '/tools/trip-budget/',
  });
}
