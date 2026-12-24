export type RoundingMode = 'none' | 'ceil-1' | 'ceil-5';

export interface SplitBillInput {
  subtotal: number; // 帳單小計（港元）
  people: number; // 人數
  hasServiceCharge: boolean; // 是否加一服務費（10%）
  rounding: RoundingMode; // 每位尾數進位選項
}

export interface SplitBillResult {
  subtotalCents: number;
  serviceChargeCents: number;
  totalCents: number;
  people: number;
  exactPerPersonCents: number;
  perPersonCents: number;
  collectedTotalCents: number;
  diffCents: number; // 實際收款減應付總額（正數代表多收咗尾數）
  subtotal: number;
  serviceCharge: number;
  total: number;
  perPerson: number;
  collectedTotal: number;
  diff: number;
}

function toSafeCents(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100);
}

function toSafePeople(people: number): number {
  if (!Number.isFinite(people) || people < 1) return 1;
  return Math.floor(people);
}

/**
 * AA 制夾錢計數機
 * 全程以毫子（cents）整數運算，避免 JS 浮點數誤差
 */
export function calcSplitBill(input: SplitBillInput): SplitBillResult {
  const subtotalCents = toSafeCents(input.subtotal);
  const people = toSafePeople(input.people);
  const serviceChargeCents = input.hasServiceCharge
    ? Math.round((subtotalCents * 10) / 100)
    : 0;
  const totalCents = subtotalCents + serviceChargeCents;

  const exactPerPersonCents = Math.round(totalCents / people);
  let perPersonCents = exactPerPersonCents;

  if (input.rounding === 'ceil-1') {
    perPersonCents = Math.ceil(totalCents / people / 100) * 100;
  } else if (input.rounding === 'ceil-5') {
    perPersonCents = Math.ceil(totalCents / people / 500) * 500;
  }

  const collectedTotalCents = perPersonCents * people;
  const diffCents = collectedTotalCents - totalCents;

  return {
    subtotalCents,
    serviceChargeCents,
    totalCents,
    people,
    exactPerPersonCents,
    perPersonCents,
    collectedTotalCents,
    diffCents,
    subtotal: subtotalCents / 100,
    serviceCharge: serviceChargeCents / 100,
    total: totalCents / 100,
    perPerson: perPersonCents / 100,
    collectedTotal: collectedTotalCents / 100,
    diff: diffCents / 100,
  };
}

export function formatMoney(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 1e-9;
  return isWhole
    ? `$${Math.round(amount).toLocaleString('en-HK')}`
    : `$${amount.toLocaleString('en-HK', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
}

export function buildSplitBillSummary(
  result: SplitBillResult,
  hasServiceCharge: boolean,
  rounding: RoundingMode
): string {
  const lines = [
    `【AA 制夾錢明細】`,
    `帳單小計：${formatMoney(result.subtotal)}`,
  ];
  if (hasServiceCharge) {
    lines.push(`加一服務費 (10%)：${formatMoney(result.serviceCharge)}`);
  }
  lines.push(`應付總額：${formatMoney(result.total)}`);
  lines.push(`人數：${result.people} 位`);
  lines.push(`每人應付：${formatMoney(result.perPerson)}`);
  if (rounding !== 'none' && result.diff !== 0) {
    const roundingLabel = rounding === 'ceil-1' ? '進位至 $1' : '進位至 $5';
    lines.push(
      `尾數處理：${roundingLabel}（共收 ${formatMoney(result.collectedTotal)}，差額 ${
        result.diff > 0 ? '+' : ''
      }${formatMoney(result.diff)}）`
    );
  }
  return lines.join('\n');
}
