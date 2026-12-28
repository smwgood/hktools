import { buildResultShareText } from './share';
import { formatHkdAmount } from './currency';

export type BudgetScope = 'group' | 'per-person';

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number; // 折算港元
  currency?: 'HKD' | 'FOREIGN';
  originalAmount?: number;
}

export interface TripBudgetInput {
  totalBudget: number; // 總預算(HKD；NaN代表空白未填)
  fixedCost: number; // 固定開支合計(機票+酒店+保險+機場交通，HKD)
  days: number; // 旅程日數
  remainingDays?: number; // 剩餘日數(預設等於days)
  people?: number; // 人數(預設1)
  scope?: BudgetScope; // 'group' | 'per-person'
  hkdToForeignRate: number; // 1 HKD兌幾多外幣(0代表唔換算)
  currencyCode?: string; // 自填貨幣(例JPY/TWD)
  souvenirReserve?: number; // 預留手信(HKD)
  emergencyReserve?: number; // 緊急錢(HKD)
  cardFeePct?: number; // 信用卡海外簽賬費率(%，用家自填)
  expenses: ExpenseItem[]; // 已紀錄洗費(已折算HKD)
}

export interface TripBudgetResult {
  valid: boolean;
  error?: string;
  scope: BudgetScope;
  people: number;
  divisor: number;
  availableTotal: number; // 扣固定開支後可動用總額
  spendableAfterReserve: number; // 再扣手信與緊急錢後可用
  dailyBudget: number; // 每日平均預算(按scope)
  remainingDailyBudget: number; // 按剩餘日數重算之每日可用(按scope)
  spentTotal: number; // 已紀錄洗費總額
  remainingTotal: number; // 剩餘可動用金額(扣固定及洗費)
  remainingScoped: number; // 按scope
  dailyBudgetForeign: number;
  remainingForeign: number;
  isFixedOverBudget: boolean;
  isOverSpent: boolean;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function convertForeignExpenseToHkd(
  foreignAmount: number,
  hkdToForeignRate: number,
  cardFeePct = 0
): number | null {
  if (!Number.isFinite(foreignAmount) || foreignAmount <= 0) return null;
  if (!Number.isFinite(hkdToForeignRate) || hkdToForeignRate <= 0) return null;
  const feeMult = 1 + nonNeg(cardFeePct) / 100;
  return round2((foreignAmount / hkdToForeignRate) * feeMult);
}

export function calcTripBudget(input: TripBudgetInput): TripBudgetResult {
  const scope: BudgetScope = input.scope === 'per-person' ? 'per-person' : 'group';
  const people = Number.isFinite(input.people) && (input.people ?? 1) >= 1 ? Math.floor(Number(input.people)) : 1;
  const divisor = scope === 'per-person' ? people : 1;

  const empty = (error: string): TripBudgetResult => ({
    valid: false,
    error,
    scope,
    people,
    divisor,
    availableTotal: 0,
    spendableAfterReserve: 0,
    dailyBudget: 0,
    remainingDailyBudget: 0,
    spentTotal: 0,
    remainingTotal: 0,
    remainingScoped: 0,
    dailyBudgetForeign: 0,
    remainingForeign: 0,
    isFixedOverBudget: false,
    isOverSpent: false,
  });

  if (!Number.isFinite(input.totalBudget) || input.totalBudget <= 0) {
    return empty('請先填入總預算($)');
  }
  if (Number.isFinite(input.fixedCost) && input.fixedCost < 0) {
    return empty('固定開支唔可以係負數');
  }
  const rawDays = Number.isFinite(input.days) ? Math.floor(input.days) : 0;
  if (rawDays <= 0) {
    return empty('旅程日數必須大於0');
  }

  const totalBudget = nonNeg(input.totalBudget);
  const fixedCost = nonNeg(input.fixedCost);
  const souvenir = nonNeg(input.souvenirReserve ?? 0);
  const emergency = nonNeg(input.emergencyReserve ?? 0);
  const rate = nonNeg(input.hkdToForeignRate);
  const remDaysRaw = Number.isFinite(input.remainingDays) ? Math.floor(Number(input.remainingDays)) : rawDays;
  const remDays = remDaysRaw >= 1 ? remDaysRaw : rawDays;

  const totalCents = Math.round(totalBudget * 100);
  const fixedCents = Math.round(fixedCost * 100);
  const availableCents = totalCents - fixedCents;
  const spentCents = (input.expenses || []).reduce(
    (sum, item) => sum + Math.round(nonNeg(item.amount) * 100),
    0
  );
  const remainingCents = availableCents - spentCents;

  const availableTotal = availableCents / 100;
  const spendableAfterReserve = round2(availableTotal - souvenir - emergency);
  const spentTotal = spentCents / 100;
  const remainingTotal = remainingCents / 100;

  const dailyBudget = round2((availableTotal / rawDays) / divisor);
  const remainingDailyBudget = round2((remainingTotal / remDays) / divisor);
  const remainingScoped = round2(remainingTotal / divisor);

  return {
    valid: true,
    scope,
    people,
    divisor,
    availableTotal,
    spendableAfterReserve,
    dailyBudget,
    remainingDailyBudget,
    spentTotal,
    remainingTotal,
    remainingScoped,
    dailyBudgetForeign: rate > 0 ? round2(dailyBudget * rate) : 0,
    remainingForeign: rate > 0 ? round2(remainingScoped * rate) : 0,
    isFixedOverBudget: fixedCents > totalCents,
    isOverSpent: remainingCents < 0,
  };
}

export function formatTripHkd(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  return `${safe < 0 ? '-' : ''}${formatHkdAmount(Math.abs(safe))}`;
}

function getTripBudgetSummaryParts(
  input: TripBudgetInput,
  res: TripBudgetResult
): { title: string; body: string } | null {
  if (!res.valid) return null;
  const days = Math.floor(input.days);
  if (days <= 0) return null;
  const scopeTag = res.scope === 'per-person' ? `每人(${res.people}人攤分)` : `全團(${res.people}人)`;
  const curLabel = (input.currencyCode || '').trim() || '外幣';
  const rate = nonNeg(input.hkdToForeignRate);

  const lines: string[] = [
    `計法：${scopeTag}｜按你輸入計，非即時報價`,
    `總預算：${formatTripHkd(nonNeg(input.totalBudget))}`,
    `固定開支：${formatTripHkd(nonNeg(input.fixedCost))}`,
    `可動用總額：${formatTripHkd(res.availableTotal)}`,
    `每日平均：${formatTripHkd(res.dailyBudget)}`,
  ];

  if (res.spentTotal > 0) {
    lines.push(`已紀錄洗費：${formatTripHkd(res.spentTotal)}`);
    lines.push(`剩餘預算：${formatTripHkd(res.remainingTotal)}`);
  }

  if (rate > 0 && Number.isFinite(res.dailyBudgetForeign)) {
    lines.push(
      `每日${curLabel}：約${res.dailyBudgetForeign.toLocaleString('en-HK', {
        maximumFractionDigits: 2,
      })}`
    );
  }

  return {
    title: `外遊洗費預算(${days}日)`,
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
