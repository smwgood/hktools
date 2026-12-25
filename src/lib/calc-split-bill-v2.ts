import { buildResultShareText } from './share';

export type SplitModeV2 = 'equal' | 'itemized' | 'multi';
export type V2RoundingMode = 'exact' | 'ceil-0.1' | 'ceil-1' | 'ceil-5' | 'round-1';
export type DiscountMode = 'none' | 'percent' | 'fixed';
export type ServiceBaseMode = 'afterDiscount' | 'original';
export type DiffOwnerMode = 'payer' | 'host';

export interface Participant {
  id: string;
  name: string;
}

export interface ExtraFee {
  id: string;
  label: string;
  amountCents: number;
  assigneeIds?: string[]; // empty/undefined =全員均分
}

export interface BillItem {
  id: string;
  name: string;
  amountCents: number;
  weights: Record<string, number>;
}

export interface MultiExpense {
  id: string;
  name: string;
  amountCents: number;
  payerId: string;
  weights: Record<string, number>;
}

export interface BillAdjustments {
  discountMode: DiscountMode;
  discountValue: number; // percent (0-100) or cents if fixed
  serviceRate: number; // e.g. 0, 10, or custom (0-50)
  serviceBase: ServiceBaseMode;
  extras: ExtraFee[];
}

export interface ParseResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

export function formatHkd(cents: number): string {
  const safe = Math.round(Number.isFinite(cents) ? cents : 0);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe) / 100;
  return `${sign}HK$${abs.toLocaleString('en-HK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function parseAmountCents(raw: string, allowZero = false): ParseResult<number> {
  const s = raw.trim();
  if (!s) return { ok: false, error: '請輸入金額。' };
  if (!/^-?\d+(\.\d+)?$/.test(s)) return { ok: false, error: '請輸入有效數字。' };
  const n = Number(s);
  if (!Number.isFinite(n)) return { ok: false, error: '請輸入有效數字。' };
  if (n < 0) return { ok: false, error: '金額唔可以係負數。' };
  if (/\.\d{3,}$/.test(s)) return { ok: false, error: '金額最多只支援兩位小數。' };
  const cents = Math.round(n * 100);
  if (!allowZero && cents === 0) return { ok: false, error: '金額必須大於HK$0.00。' };
  return { ok: true, value: cents };
}

export function parsePeopleCount(raw: string): ParseResult<number> {
  const s = raw.trim();
  if (!s) return { ok: false, error: '請輸入人數。' };
  if (!/^-?\d+(\.\d+)?$/.test(s)) return { ok: false, error: '人數必須係整數。' };
  if (s.includes('.')) return { ok: false, error: '人數唔可以係小數。' };
  const n = parseInt(s, 10);
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: '人數必須大於0。' };
  if (n < 2) return { ok: false, error: '夾錢人數最少要有2位(包括付款人)。' };
  if (n > 100) return { ok: false, error: '人數最多支援100位。' };
  return { ok: true, value: n };
}

export function validateParticipants(list: Participant[]): string | null {
  if (list.length < 2) return '參加者最少要有2位。';
  if (list.length > 30) return '參加者上限為30位。';
  const seen = new Set<string>();
  for (const p of list) {
    const name = p.name.trim();
    if (!name) return '參加者姓名唔可以空白。';
    const key = name.toLowerCase();
    if (seen.has(key)) return `參加者姓名重複：「${name}」。`;
    seen.add(key);
  }
  return null;
}

export function applyRoundingCents(cents: number, mode: V2RoundingMode): number {
  if (mode === 'exact') return Math.round(cents);
  if (mode === 'ceil-0.1') return Math.ceil(cents / 10) * 10;
  if (mode === 'ceil-1') return Math.ceil(cents / 100) * 100;
  if (mode === 'ceil-5') return Math.ceil(cents / 500) * 500;
  return Math.round(cents / 100) * 100; // round-1
}

export function getRoundingLabel(mode: V2RoundingMode): string {
  switch (mode) {
    case 'exact':
      return '精確至仙';
    case 'ceil-0.1':
      return '向上進位至HK$0.10';
    case 'ceil-1':
      return '向上進位至HK$1.00';
    case 'ceil-5':
      return '向上進位至HK$5.00';
    case 'round-1':
      return '四捨五入至HK$1.00';
  }
}

/**
 * Exact integer-cents allocation by positive weights (stable largest-remainder).
 * Guarantees sum of returned array === totalCents.
 */
export function allocateByWeights(totalCents: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const wSum = safeWeights.reduce((a, b) => a + b, 0);
  if (wSum <= 0) return new Array(n).fill(0);

  const sign = totalCents < 0 ? -1 : 1;
  const absTotal = Math.abs(Math.round(totalCents));

  const raw = safeWeights.map((w) => (absTotal * w) / wSum);
  const floors = raw.map((r) => Math.floor(r));
  let remainder = absTotal - floors.reduce((a, b) => a + b, 0);

  const order = raw
    .map((r, i) => ({ i, frac: r - floors[i], w: safeWeights[i] }))
    .filter((x) => x.w > 0)
    .sort((a, b) => {
      if (Math.abs(b.frac - a.frac) > 1e-12) return b.frac - a.frac;
      return a.i - b.i;
    });

  for (let k = 0; k < remainder && k < order.length; k += 1) {
    floors[order[k].i] += 1;
  }

  return floors.map((v) => v * sign);
}

function calcAdjustments(subtotalCents: number, adj: BillAdjustments): {
  ok: boolean;
  error?: string;
  discountCents: number;
  serviceBaseCents: number;
  serviceChargeCents: number;
  extrasTotalCents: number;
  billTotalCents: number;
} {
  if (!Number.isFinite(adj.serviceRate) || adj.serviceRate < 0 || adj.serviceRate > 50) {
    return {
      ok: false,
      error: '服務費率須介乎0%至50%。',
      discountCents: 0,
      serviceBaseCents: 0,
      serviceChargeCents: 0,
      extrasTotalCents: 0,
      billTotalCents: 0,
    };
  }

  let discountCents = 0;
  if (adj.discountMode === 'percent') {
    if (!Number.isFinite(adj.discountValue) || adj.discountValue < 0 || adj.discountValue > 100) {
      return {
        ok: false,
        error: '折扣百分比須介乎0%至100%。',
        discountCents: 0,
        serviceBaseCents: 0,
        serviceChargeCents: 0,
        extrasTotalCents: 0,
        billTotalCents: 0,
      };
    }
    discountCents = Math.round((subtotalCents * adj.discountValue) / 100);
  } else if (adj.discountMode === 'fixed') {
    if (!Number.isFinite(adj.discountValue) || adj.discountValue < 0) {
      return {
        ok: false,
        error: '折扣金額唔可以係負數。',
        discountCents: 0,
        serviceBaseCents: 0,
        serviceChargeCents: 0,
        extrasTotalCents: 0,
        billTotalCents: 0,
      };
    }
    discountCents = Math.round(adj.discountValue);
    if (discountCents > subtotalCents) {
      return {
        ok: false,
        error: '折扣金額唔可以大過小計。',
        discountCents: 0,
        serviceBaseCents: 0,
        serviceChargeCents: 0,
        extrasTotalCents: 0,
        billTotalCents: 0,
      };
    }
  }

  const afterDiscountCents = subtotalCents - discountCents;
  const serviceBaseCents = adj.serviceBase === 'original' ? subtotalCents : afterDiscountCents;
  const serviceChargeCents = Math.round((serviceBaseCents * adj.serviceRate) / 100);
  const extrasTotalCents = adj.extras.reduce((sum, e) => sum + Math.max(0, Math.round(e.amountCents)), 0);
  const billTotalCents = afterDiscountCents + serviceChargeCents + extrasTotalCents;

  return {
    ok: true,
    discountCents,
    serviceBaseCents,
    serviceChargeCents,
    extrasTotalCents,
    billTotalCents,
  };
}

export interface EqualSplitV2Input {
  subtotalCents: number;
  people: number;
  payerName?: string;
  adjustments: BillAdjustments;
  rounding: V2RoundingMode;
  diffOwner: DiffOwnerMode;
}

export interface EqualSplitV2Result {
  ok: boolean;
  error?: string;
  subtotalCents: number;
  discountCents: number;
  serviceBaseCents: number;
  serviceChargeCents: number;
  extrasTotalCents: number;
  billTotalCents: number;
  people: number;
  payerName: string;
  sharesCents: number[]; // exact shares when rounding='exact', or uniform rounded shares otherwise
  perPersonCents: number;
  payerOwnShareCents: number;
  othersTotalTransferCents: number;
  collectedTotalCents: number;
  diffCents: number;
  extraCentCount: number; // how many people got +1 cent in exact mode
  diffOwner: DiffOwnerMode;
  rounding: V2RoundingMode;
}

export function calcEqualSplitV2(input: EqualSplitV2Input): EqualSplitV2Result {
  const payerName = (input.payerName ?? '').trim() || '付款人';
  const empty: EqualSplitV2Result = {
    ok: false,
    subtotalCents: 0,
    discountCents: 0,
    serviceBaseCents: 0,
    serviceChargeCents: 0,
    extrasTotalCents: 0,
    billTotalCents: 0,
    people: input.people,
    payerName,
    sharesCents: [],
    perPersonCents: 0,
    payerOwnShareCents: 0,
    othersTotalTransferCents: 0,
    collectedTotalCents: 0,
    diffCents: 0,
    extraCentCount: 0,
    diffOwner: input.diffOwner,
    rounding: input.rounding,
  };

  if (!Number.isInteger(input.people) || input.people < 2) {
    return { ...empty, error: '夾錢人數最少要有2位(包括付款人)。' };
  }
  if (!Number.isFinite(input.subtotalCents) || input.subtotalCents <= 0) {
    return { ...empty, error: '帳單小計必須大於HK$0.00。' };
  }

  const adj = calcAdjustments(input.subtotalCents, input.adjustments);
  if (!adj.ok) {
    return { ...empty, error: adj.error };
  }

  const people = input.people;
  const total = adj.billTotalCents;

  if (input.rounding === 'exact') {
    const shares = allocateByWeights(total, new Array(people).fill(1));
    const baseShare = Math.floor(total / people);
    const extraCentCount = total - baseShare * people;
    const payerOwn = shares[0];
    const othersTotal = total - payerOwn;

    return {
      ok: true,
      subtotalCents: input.subtotalCents,
      discountCents: adj.discountCents,
      serviceBaseCents: adj.serviceBaseCents,
      serviceChargeCents: adj.serviceChargeCents,
      extrasTotalCents: adj.extrasTotalCents,
      billTotalCents: total,
      people,
      payerName,
      sharesCents: shares,
      perPersonCents: shares[0],
      payerOwnShareCents: payerOwn,
      othersTotalTransferCents: othersTotal,
      collectedTotalCents: total,
      diffCents: 0,
      extraCentCount,
      diffOwner: input.diffOwner,
      rounding: input.rounding,
    };
  }

  const perPerson = applyRoundingCents(total / people, input.rounding);
  const othersTotal = perPerson * (people - 1);
  const collectedTotal = perPerson * people;
  const diffCents = collectedTotal - total;

  return {
    ok: true,
    subtotalCents: input.subtotalCents,
    discountCents: adj.discountCents,
    serviceBaseCents: adj.serviceBaseCents,
    serviceChargeCents: adj.serviceChargeCents,
    extrasTotalCents: adj.extrasTotalCents,
    billTotalCents: total,
    people,
    payerName,
    sharesCents: new Array(people).fill(perPerson),
    perPersonCents: perPerson,
    payerOwnShareCents: perPerson,
    othersTotalTransferCents: othersTotal,
    collectedTotalCents: collectedTotal,
    diffCents,
    extraCentCount: 0,
    diffOwner: input.diffOwner,
    rounding: input.rounding,
  };
}

export interface ItemizedPersonBreakdown {
  id: string;
  name: string;
  itemSubtotalCents: number;
  discountCents: number;
  serviceChargeCents: number;
  extrasCents: number;
  exactTotalCents: number;
  finalPayableCents: number;
  isPayer: boolean;
}

export interface ItemizedSplitV2Result {
  ok: boolean;
  error?: string;
  subtotalCents: number;
  discountCents: number;
  serviceChargeCents: number;
  extrasTotalCents: number;
  billTotalCents: number;
  collectedTotalCents: number;
  diffCents: number;
  payerId: string;
  payerName: string;
  people: ItemizedPersonBreakdown[];
}

export function calcItemizedSplitV2(opts: {
  participants: Participant[];
  items: BillItem[];
  adjustments: BillAdjustments;
  payerId: string;
  rounding: V2RoundingMode;
}): ItemizedSplitV2Result {
  const empty: ItemizedSplitV2Result = {
    ok: false,
    subtotalCents: 0,
    discountCents: 0,
    serviceChargeCents: 0,
    extrasTotalCents: 0,
    billTotalCents: 0,
    collectedTotalCents: 0,
    diffCents: 0,
    payerId: opts.payerId,
    payerName: '付款人',
    people: [],
  };

  const pErr = validateParticipants(opts.participants);
  if (pErr) return { ...empty, error: pErr };
  if (opts.items.length === 0) return { ...empty, error: '請最少新增1個項目。' };

  const pIds = opts.participants.map((p) => p.id);
  const subtotals = new Map<string, number>();
  pIds.forEach((id) => subtotals.set(id, 0));

  let subtotalCents = 0;
  for (const item of opts.items) {
    if (!Number.isFinite(item.amountCents) || item.amountCents <= 0) {
      return { ...empty, error: `項目「${item.name || '未命名'}」金額無效。` };
    }
    const ws = pIds.map((id) => {
      const w = item.weights[id] ?? 0;
      return Number.isFinite(w) && w > 0 ? w : 0;
    });
    if (ws.reduce((a, b) => a + b, 0) <= 0) {
      return { ...empty, error: `項目「${item.name || '未命名'}」未有揀選分攤者或全部權重為0。` };
    }
    const alloc = allocateByWeights(item.amountCents, ws);
    pIds.forEach((id, idx) => {
      subtotals.set(id, (subtotals.get(id) ?? 0) + alloc[idx]);
    });
    subtotalCents += item.amountCents;
  }

  const adj = calcAdjustments(subtotalCents, opts.adjustments);
  if (!adj.ok) return { ...empty, error: adj.error };

  const propWeights = pIds.map((id) => subtotals.get(id) ?? 0);
  const discountShares = allocateByWeights(adj.discountCents, propWeights);
  const serviceShares = allocateByWeights(adj.serviceChargeCents, propWeights);

  const extraShares = new Array(pIds.length).fill(0);
  for (const ex of opts.adjustments.extras) {
    if (ex.amountCents <= 0) continue;
    const assigned = ex.assigneeIds && ex.assigneeIds.length > 0 ? new Set(ex.assigneeIds) : null;
    const ew = pIds.map((id) => (!assigned || assigned.has(id) ? 1 : 0));
    if (ew.reduce((a, b) => a + b, 0) <= 0) continue;
    const eAlloc = allocateByWeights(ex.amountCents, ew);
    eAlloc.forEach((v, idx) => {
      extraShares[idx] += v;
    });
  }

  const payer = opts.participants.find((p) => p.id === opts.payerId) ?? opts.participants[0];
  let collectedTotalCents = 0;

  const people: ItemizedPersonBreakdown[] = opts.participants.map((p, idx) => {
    const itemSub = subtotals.get(p.id) ?? 0;
    const disc = discountShares[idx];
    const svc = serviceShares[idx];
    const ext = extraShares[idx];
    const exact = itemSub - disc + svc + ext;
    const finalPayable = opts.rounding === 'exact' ? exact : applyRoundingCents(exact, opts.rounding);
    collectedTotalCents += finalPayable;
    return {
      id: p.id,
      name: p.name.trim(),
      itemSubtotalCents: itemSub,
      discountCents: disc,
      serviceChargeCents: svc,
      extrasCents: ext,
      exactTotalCents: exact,
      finalPayableCents: finalPayable,
      isPayer: p.id === payer.id,
    };
  });

  return {
    ok: true,
    subtotalCents,
    discountCents: adj.discountCents,
    serviceChargeCents: adj.serviceChargeCents,
    extrasTotalCents: adj.extrasTotalCents,
    billTotalCents: adj.billTotalCents,
    collectedTotalCents,
    diffCents: collectedTotalCents - adj.billTotalCents,
    payerId: payer.id,
    payerName: payer.name.trim(),
    people,
  };
}

export interface SettlementTransfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amountCents: number;
}

export interface MultiPersonBalance {
  id: string;
  name: string;
  paidCents: number;
  shareCents: number;
  netCents: number; // positive = 應收回, negative = 應畀出
}

export interface MultiPayerResult {
  ok: boolean;
  error?: string;
  totalExpenseCents: number;
  balances: MultiPersonBalance[];
  transfers: SettlementTransfer[];
}

export function calcMultiPayerV2(opts: {
  participants: Participant[];
  expenses: MultiExpense[];
}): MultiPayerResult {
  const empty: MultiPayerResult = {
    ok: false,
    totalExpenseCents: 0,
    balances: [],
    transfers: [],
  };

  const pErr = validateParticipants(opts.participants);
  if (pErr) return { ...empty, error: pErr };
  if (opts.expenses.length === 0) return { ...empty, error: '請最少新增1筆開支。' };

  const pIds = opts.participants.map((p) => p.id);
  const pSet = new Set(pIds);
  const paid = new Map<string, number>();
  const share = new Map<string, number>();
  pIds.forEach((id) => {
    paid.set(id, 0);
    share.set(id, 0);
  });

  let totalExpenseCents = 0;
  for (const exp of opts.expenses) {
    if (!Number.isFinite(exp.amountCents) || exp.amountCents <= 0) {
      return { ...empty, error: `開支「${exp.name || '未命名'}」金額無效。` };
    }
    if (!exp.payerId || !pSet.has(exp.payerId)) {
      return { ...empty, error: `開支「${exp.name || '未命名'}」未揀選有效付款人。` };
    }
    const ws = pIds.map((id) => {
      const w = exp.weights[id] ?? 0;
      return Number.isFinite(w) && w > 0 ? w : 0;
    });
    if (ws.reduce((a, b) => a + b, 0) <= 0) {
      return { ...empty, error: `開支「${exp.name || '未命名'}」未有揀選分攤者或全部權重為0。` };
    }
    paid.set(exp.payerId, (paid.get(exp.payerId) ?? 0) + exp.amountCents);
    const alloc = allocateByWeights(exp.amountCents, ws);
    pIds.forEach((id, idx) => {
      share.set(id, (share.get(id) ?? 0) + alloc[idx]);
    });
    totalExpenseCents += exp.amountCents;
  }

  const balances: MultiPersonBalance[] = opts.participants.map((p) => {
    const pAmt = paid.get(p.id) ?? 0;
    const sAmt = share.get(p.id) ?? 0;
    return {
      id: p.id,
      name: p.name.trim(),
      paidCents: pAmt,
      shareCents: sAmt,
      netCents: pAmt - sAmt,
    };
  });

  // Min-transfer greedy settlement (never self-transfer, never 0)
  const debtors = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ id: b.id, name: b.name, amt: -b.netCents }))
    .sort((a, b) => b.amt - a.amt);
  const creditors = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ id: b.id, name: b.name, amt: b.netCents }))
    .sort((a, b) => b.amt - a.amt);

  const transfers: SettlementTransfer[] = [];
  let di = 0;
  let ci = 0;
  while (di < debtors.length && ci < creditors.length) {
    const d = debtors[di];
    const c = creditors[ci];
    const pay = Math.min(d.amt, c.amt);
    if (pay > 0 && d.id !== c.id) {
      transfers.push({
        fromId: d.id,
        fromName: d.name,
        toId: c.id,
        toName: c.name,
        amountCents: pay,
      });
    }
    d.amt -= pay;
    c.amt -= pay;
    if (d.amt === 0) di += 1;
    if (c.amt === 0) ci += 1;
  }

  return {
    ok: true,
    totalExpenseCents,
    balances,
    transfers,
  };
}

export function formatPayerLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed === '付款人') return '付款人';
  return `${trimmed}(付款人)`;
}

export function buildEqualPreview(
  res: EqualSplitV2Result,
  opts?: { eventTitle?: string; payNote?: string }
): string {
  const heading = opts?.eventTitle?.trim() || 'AA制夾錢明細';
  const lines = [`【${heading}】`, `總額：${formatHkd(res.billTotalCents)}`];
  if (res.discountCents > 0) lines.push(`折扣：-${formatHkd(res.discountCents)}`);
  if (res.serviceChargeCents > 0) lines.push(`服務費：${formatHkd(res.serviceChargeCents)}`);
  if (res.extrasTotalCents > 0) lines.push(`額外收費：${formatHkd(res.extrasTotalCents)}`);
  lines.push(`人數：${res.people}人(包括${res.payerName})`);

  if (res.rounding === 'exact' && res.extraCentCount > 0) {
    const base = Math.floor(res.billTotalCents / res.people);
    lines.push(
      `每人份額：${res.extraCentCount}位${formatHkd(base + 1)}、${res.people - res.extraCentCount}位${formatHkd(base)}`
    );
  } else {
    lines.push(`每人份額：${formatHkd(res.perPersonCents)}`);
  }

  lines.push(`${formatPayerLabel(res.payerName)}：自己份額 ${formatHkd(res.payerOwnShareCents)}`);
  lines.push(`其他人合共應轉帳：${formatHkd(res.othersTotalTransferCents)}`);

  if (res.rounding !== 'exact' && res.diffCents !== 0) {
    const owner = res.diffOwner === 'host' ? '主辦人' : res.payerName;
    if (res.diffCents > 0) {
      lines.push(`尾數差額：${getRoundingLabel(res.rounding)}，多收${formatHkd(res.diffCents)}(歸${owner})`);
    } else {
      lines.push(`尾數差額：${getRoundingLabel(res.rounding)}，少收${formatHkd(-res.diffCents)}(由${owner}補貼)`);
    }
  }
  if (opts?.payNote?.trim()) {
    lines.push(`收款備註：${opts.payNote.trim()}`);
  }
  return lines.join('\n');
}

export function buildItemizedPreview(
  res: ItemizedSplitV2Result,
  opts?: { eventTitle?: string; payNote?: string }
): string {
  const heading = opts?.eventTitle?.trim() || '逐項分攤夾錢明細';
  const lines = [`【${heading}】`, `總額：${formatHkd(res.billTotalCents)}`];
  for (const p of res.people) {
    if (p.isPayer) {
      lines.push(`${formatPayerLabel(p.name)}：自己份額 ${formatHkd(p.finalPayableCents)}`);
    } else {
      lines.push(`${p.name}：應轉帳 ${formatHkd(p.finalPayableCents)}`);
    }
  }
  const others = res.people
    .filter((p) => !p.isPayer)
    .reduce((sum, p) => sum + p.finalPayableCents, 0);
  lines.push(`其他人合共轉帳：${formatHkd(others)}`);
  if (res.diffCents !== 0) {
    lines.push(
      res.diffCents > 0
        ? `尾數差額：多收${formatHkd(res.diffCents)}`
        : `尾數差額：少收${formatHkd(-res.diffCents)}`
    );
  }
  if (opts?.payNote?.trim()) {
    lines.push(`收款備註：${opts.payNote.trim()}`);
  }
  return lines.join('\n');
}

export function buildMultiPayerPreview(
  res: MultiPayerResult,
  expenses: MultiExpense[],
  participants: Participant[],
  opts?: { eventTitle?: string; payNote?: string }
): string {
  const heading = opts?.eventTitle?.trim() || '多人墊付結算';
  const pMap = new Map(participants.map((p) => [p.id, p.name.trim()]));
  const lines = [`【${heading}】`, `開支總額：${formatHkd(res.totalExpenseCents)}`];
  expenses.forEach((e) => {
    lines.push(`・${e.name || '開支'}：${formatHkd(e.amountCents)}(${pMap.get(e.payerId) || '付款人'}先付)`);
  });
  lines.push('— 每位淨額 —');
  for (const b of res.balances) {
    if (b.netCents > 0) lines.push(`${b.name}：應收回 ${formatHkd(b.netCents)}`);
    else if (b.netCents < 0) lines.push(`${b.name}：應畀出 ${formatHkd(-b.netCents)}`);
    else lines.push(`${b.name}：已結清`);
  }
  lines.push('— 最終轉帳 —');
  if (res.transfers.length === 0) {
    lines.push('已經結清，唔使再轉帳');
  } else {
    for (const t of res.transfers) {
      lines.push(`${t.fromName} → ${t.toName} ${formatHkd(t.amountCents)}`);
    }
  }
  if (opts?.payNote?.trim()) {
    lines.push(`收款備註：${opts.payNote.trim()}`);
  }
  return lines.join('\n');
}

export function buildSplitBillV2ShareText(copyText: string): string {
  return buildResultShareText({
    icon: '🧾',
    title: 'AA制夾錢',
    resultText: copyText,
    cta: '你都計吓：',
    slug: 'split-bill',
    url: '/tools/split-bill/',
  });
}
