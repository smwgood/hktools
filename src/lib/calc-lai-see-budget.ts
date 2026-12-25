import { formatHkdAmount } from './currency';

export const DENOMINATIONS = [1000, 500, 100, 50, 20, 10] as const;
export type Denomination = (typeof DENOMINATIONS)[number];

export const QUICK_AMOUNTS = [10, 20, 50, 100, 200, 500, 1000] as const;
export const MAX_GROUPS = 12;

export interface LaiSeeGroupInput {
  id: string;
  name: string;
  people: number;
  amount: number;
  packetsPerPerson: 1 | 2;
}

export interface LaiSeeBudgetInput {
  groups: LaiSeeGroupInput[];
  reserveCount?: number;
  reserveAmount?: number;
  existingNotes?: Partial<Record<Denomination, number>>;
  budgetCap?: number;
}

export interface GroupEvaluation {
  id: string;
  name: string;
  people: number;
  amount: number;
  packetsPerPerson: 1 | 2;
  packets: number;
  subtotal: number;
  coinRemainderPerPacket: number;
  hasFourHint: boolean;
  errors: {
    people?: string;
    amount?: string;
  };
}

export interface NoteBreakdown {
  needed: Record<Denomination, number>;
  existing: Record<Denomination, number>;
  toExchange: Record<Denomination, number>;
  coinRemainderTotal: number;
  coinRemainderDetails: Array<{ label: string; amount: number; count: number }>;
  hasAnyExisting: boolean;
}

export interface LaiSeeBudgetResult {
  status: 'ok' | 'empty' | 'invalid';
  groups: GroupEvaluation[];
  reservePackets: number;
  reserveAmount: number;
  reserveSubtotal: number;
  reserveErrors: {
    reserveCount?: string;
    reserveAmount?: string;
  };
  existingErrors: Partial<Record<Denomination, string>>;
  budgetCapError?: string;
  totalPackets: number;
  totalBudget: number;
  notes: NoteBreakdown;
  budgetCap?: number;
  budgetRemaining?: number; // 正數為仲剩，負數為超支
  fourHintAmounts: number[];
}

export function createDefaultGroups(): LaiSeeGroupInput[] {
  return [
    { id: 'parents', name: '父母/長輩', people: 2, amount: 500, packetsPerPerson: 1 },
    { id: 'relatives', name: '親戚小朋友', people: 6, amount: 100, packetsPerPerson: 1 },
    { id: 'colleagues', name: '同事', people: 10, amount: 50, packetsPerPerson: 1 },
    { id: 'others', name: '其他', people: 0, amount: 20, packetsPerPerson: 1 },
  ];
}

export function emptyNoteMap(): Record<Denomination, number> {
  return {
    1000: 0,
    500: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
  };
}

export function splitPacketAmount(amount: number): {
  notes: Record<Denomination, number>;
  remainder: number;
} {
  const notes = emptyNoteMap();
  let left = Math.max(0, Math.round(amount));
  for (const d of DENOMINATIONS) {
    if (left >= d) {
      const count = Math.floor(left / d);
      notes[d] = count;
      left -= count * d;
    }
  }
  return { notes, remainder: left };
}

function isNonNegativeInt(val: number): boolean {
  return Number.isFinite(val) && Number.isInteger(val) && val >= 0;
}

function isPositiveInt(val: number): boolean {
  return Number.isFinite(val) && Number.isInteger(val) && val >= 1;
}

export function calculateLaiSeeBudget(input: LaiSeeBudgetInput): LaiSeeBudgetResult {
  const needed = emptyNoteMap();
  const existing = emptyNoteMap();
  const toExchange = emptyNoteMap();
  const coinRemainderDetails: Array<{ label: string; amount: number; count: number }> = [];
  const existingErrors: Partial<Record<Denomination, string>> = {};
  const reserveErrors: LaiSeeBudgetResult['reserveErrors'] = {};
  let hasInvalid = false;

  const fourSet = new Set<number>();
  let totalPackets = 0;
  let totalBudget = 0;
  let coinRemainderTotal = 0;

  const groups: GroupEvaluation[] = input.groups.map((g, idx) => {
    const label = g.name.trim() || `組別${idx + 1}`;
    const errors: GroupEvaluation['errors'] = {};
    const validPeople = isNonNegativeInt(g.people);
    const validAmount = isPositiveInt(g.amount);

    if (!validPeople) {
      errors.people = '人數要係0或正整數';
      hasInvalid = true;
    }
    if (!validAmount) {
      errors.amount = '金額要係正整數($1或以上)';
      hasInvalid = true;
    }

    const mult = g.packetsPerPerson === 2 ? 2 : 1;
    const packets = validPeople ? g.people * mult : 0;
    const subtotal = validPeople && validAmount ? packets * g.amount : 0;
    let coinRemainderPerPacket = 0;

    if (validPeople && validAmount && packets > 0) {
      const split = splitPacketAmount(g.amount);
      for (const d of DENOMINATIONS) {
        needed[d] += split.notes[d] * packets;
      }
      if (split.remainder > 0) {
        coinRemainderPerPacket = split.remainder;
        coinRemainderTotal += split.remainder * packets;
        coinRemainderDetails.push({
          label,
          amount: split.remainder,
          count: packets,
        });
      }
      if (g.amount === 40 || g.amount === 400) {
        fourSet.add(g.amount);
      }
    }

    totalPackets += packets;
    totalBudget += subtotal;

    return {
      id: g.id,
      name: label,
      people: validPeople ? g.people : 0,
      amount: validAmount ? g.amount : 0,
      packetsPerPerson: mult,
      packets,
      subtotal,
      coinRemainderPerPacket,
      hasFourHint: packets > 0 && (g.amount === 40 || g.amount === 400),
      errors,
    };
  });

  // 後備封
  const rawReserveCount = input.reserveCount ?? 0;
  const rawReserveAmount = input.reserveAmount ?? 0;
  let reservePackets = 0;
  let reserveAmount = 0;
  let reserveSubtotal = 0;

  if (!isNonNegativeInt(rawReserveCount)) {
    reserveErrors.reserveCount = '後備封數要係0或正整數';
    hasInvalid = true;
  } else if (rawReserveCount > 0) {
    reservePackets = rawReserveCount;
    if (!isPositiveInt(rawReserveAmount)) {
      reserveErrors.reserveAmount = '後備每封金額要係正整數';
      hasInvalid = true;
    } else {
      reserveAmount = rawReserveAmount;
      reserveSubtotal = reservePackets * reserveAmount;
      const split = splitPacketAmount(reserveAmount);
      for (const d of DENOMINATIONS) {
        needed[d] += split.notes[d] * reservePackets;
      }
      if (split.remainder > 0) {
        coinRemainderTotal += split.remainder * reservePackets;
        coinRemainderDetails.push({
          label: '後備封',
          amount: split.remainder,
          count: reservePackets,
        });
      }
      if (reserveAmount === 40 || reserveAmount === 400) {
        fourSet.add(reserveAmount);
      }
      totalPackets += reservePackets;
      totalBudget += reserveSubtotal;
    }
  }

  // 已有新鈔扣減
  let hasAnyExisting = false;
  for (const d of DENOMINATIONS) {
    const val = input.existingNotes?.[d] ?? 0;
    if (!isNonNegativeInt(val)) {
      existingErrors[d] = '張數要係0或正整數';
      hasInvalid = true;
    } else {
      existing[d] = val;
      if (val > 0) hasAnyExisting = true;
    }
  }

  for (const d of DENOMINATIONS) {
    toExchange[d] = Math.max(0, needed[d] - existing[d]);
  }

  // 總預算上限(可選)
  let budgetCap: number | undefined;
  let budgetCapError: string | undefined;
  let budgetRemaining: number | undefined;
  if (input.budgetCap !== undefined) {
    if (!Number.isFinite(input.budgetCap) || input.budgetCap <= 0) {
      budgetCapError = '預算上限要大過$0';
      hasInvalid = true;
    } else {
      budgetCap = input.budgetCap;
      budgetRemaining = budgetCap - totalBudget;
    }
  }

  let status: LaiSeeBudgetResult['status'] = 'ok';
  if (hasInvalid) {
    status = 'invalid';
  } else if (totalPackets === 0) {
    status = 'empty';
  }

  return {
    status,
    groups,
    reservePackets,
    reserveAmount,
    reserveSubtotal,
    reserveErrors,
    existingErrors,
    budgetCapError,
    totalPackets,
    totalBudget,
    notes: {
      needed,
      existing,
      toExchange,
      coinRemainderTotal,
      coinRemainderDetails,
      hasAnyExisting,
    },
    budgetCap,
    budgetRemaining,
    fourHintAmounts: Array.from(fourSet).sort((a, b) => a - b),
  };
}

export function buildLaiSeeCopyText(res: LaiSeeBudgetResult): string {
  if (res.status !== 'ok') return '';

  const lines: string[] = ['利是換錢清單(港幣)'];
  res.groups.forEach((g) => {
    if (g.packets <= 0) return;
    const doubleText = g.packetsPerPerson === 2 ? '×雙封' : '';
    lines.push(
      `${g.name}：${g.people}人${doubleText} × ${formatHkdAmount(g.amount)} = ${g.packets}封(${formatHkdAmount(g.subtotal)})`
    );
  });

  if (res.reservePackets > 0 && res.reserveAmount > 0) {
    lines.push(
      `後備封：${res.reservePackets}封 × ${formatHkdAmount(res.reserveAmount)} = ${formatHkdAmount(res.reserveSubtotal)}`
    );
  }

  lines.push(`總封數：${res.totalPackets}封`);
  lines.push(`總預算：${formatHkdAmount(res.totalBudget)}`);

  if (res.budgetCap !== undefined && res.budgetRemaining !== undefined) {
    lines.push(
      res.budgetRemaining >= 0
        ? `預算上限${formatHkdAmount(res.budgetCap)}：仲剩${formatHkdAmount(res.budgetRemaining)}`
        : `預算上限${formatHkdAmount(res.budgetCap)}：超支${formatHkdAmount(Math.abs(res.budgetRemaining))}`
    );
  }

  const neededParts: string[] = [];
  for (const d of DENOMINATIONS) {
    if (res.notes.needed[d] > 0) {
      neededParts.push(`${formatHkdAmount(d)}×${res.notes.needed[d]}`);
    }
  }
  if (neededParts.length > 0) {
    lines.push(`總共需要新鈔：${neededParts.join('、')}`);
  }

  if (res.notes.hasAnyExisting) {
    const exchangeParts: string[] = [];
    for (const d of DENOMINATIONS) {
      if (res.notes.needed[d] > 0) {
        exchangeParts.push(`${formatHkdAmount(d)}×${res.notes.toExchange[d]}`);
      }
    }
    if (exchangeParts.length > 0) {
      lines.push(`仲要換：${exchangeParts.join('、')}`);
    }
  }

  if (res.notes.coinRemainderTotal > 0) {
    lines.push(`另需硬幣/細面額：${formatHkdAmount(res.notes.coinRemainderTotal)}`);
  }

  return lines.join('\n');
}
