import { formatHkdCents } from './currency';

export interface RoomMember {
  id: string;
  name: string;
  nights: number; // 入住晚數
  weight: number; // 房型/床位比重(預設1，加床/小童可設0.5)
  paidAmount?: number; // 已幫手畀住先金額(原幣或港幣)
  extraBedFee?: number; // 加床固定費(直接加落該成員)
  roomId?: string; // 多房模式所屬房間id
}

export interface RoomDefinition {
  id: string;
  name: string;
  totalAmount: number;
  nights: number;
}

export interface SharedExtras {
  breakfast: number; // 共用早餐(按成員總晚數攤分)
  taxes: number; // 共用稅費(按房費比例攤分)
  deposit: number; // 共用按金預授權(獨立記錄，可選是否計入幫手畀住先)
}

export interface FxConfig {
  enabled: boolean;
  currencyCode: string; // 例:JPY/TWD/USD
  fxRate: number; // 1原幣=?HK$(用家自填，無內置匯率)
  fxDate?: string; // 參考日期(YYYY-MM-DD)
  cardFeePercent: number; // 信用卡外幣手續費(%)
}

export type RoundingMode = 'round1' | 'exact';

export interface RoomMemberShare {
  id: string;
  name: string;
  nights: number;
  weight: number;
  units: number; // nights * weight
  shareAmount: number; // 原幣/基準幣應付總額(已含進位規則)
  exactShareAmount: number; // 精確至仙應付總額
  roomBaseAmount: number; // 房費份額
  extraBedFee: number; // 加床固定費
  sharedBreakfastAmount: number; // 共用早餐份額
  sharedTaxAmount: number; // 共用稅費份額
  paidAmount: number; // 已幫手畀住先金額
  netAmount: number; // 應收(>0)/應付(<0)淨額
  hkdShareAmount: number | null; // 折合港幣(外幣模式啟用且fxRate>0)
  hkdNetAmount: number | null; // 淨額折合港幣
}

export interface SettlementTransfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number; // 轉賬金額(基準幣)
  hkdAmount: number | null; // 折合港幣
}

export type PaidStatus = 'none' | 'matched' | 'underpaid' | 'overpaid';

export interface RoomAllocationDetail {
  memberId: string;
  memberName: string;
  nights: number;
  weight: number;
  units: number;
  amount: number;
}

export interface RoomBreakdown {
  roomId: string;
  roomName: string;
  roomTotal: number;
  roomNights: number;
  roomUnits: number;
  allocations: RoomAllocationDetail[];
  subtotalCheck: number;
}

export interface RoomSplitResult {
  valid: boolean;
  totalAmount: number; // 應攤分總額(房費+加床+共用早餐+共用稅費)
  roomOnlyTotal: number;
  extraBedTotal: number;
  sharedBreakfastTotal: number;
  sharedTaxTotal: number;
  depositTotal: number; // 按金預授權(獨立顯示，不計入總額)
  totalUnits: number;
  roundingMode: RoundingMode;
  roundingDiff: number; // 進位總額減實際總額(例:+1表示進位多收$1)
  roundingAbsorberName: string; // 差額承擔/歸屬者(幫手畀住先最多人或第一位成員)
  totalPaidAmount: number; // 全員已填幫手畀住先總和
  paidDiff: number; // totalPaidAmount - totalAmount(<0尚欠, >0多咗)
  paidStatus: PaidStatus;
  roomBreakdowns: RoomBreakdown[]; // 逐房攤分明細(供計算步驟核對)
  nightMismatchWarnings: string[]; // 成員晚數同所屬房間晚數不一致警告
  shares: RoomMemberShare[];
  transfers: SettlementTransfer[];
  sumCheck: number; // 各人最終應付總和(=exactSumCheck)
  exactSumCheck: number; // 精確至仙總核對(=totalAmount)
  fxEnabled: boolean;
  currencyCode: string;
  fxMultiplier: number; // fxRate * (1 + cardFeePercent/100)
}

export interface PayeeInfo {
  payeeName: string;
  fpsInfo: string;
  paymeInfo: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
}

export interface MultiRoomInput {
  rooms: RoomDefinition[];
  members: RoomMember[];
  extras?: Partial<SharedExtras>;
  roundingMode?: RoundingMode;
  fx?: Partial<FxConfig>;
}

export const PAYEE_STORAGE_KEY = '852kit_room_split_payee_v1';

function nonNeg(v: number | undefined): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * 將 YYYY-MM-DD 轉為香港英式日期 D/M/YYYY
 */
export function formatUkDate(iso: string): string {
  const m = iso.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return iso.trim();
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return iso.trim();
  return `${d}/${mo}/${y}`;
}

/**
 * 由入住/退房日期(YYYY-MM-DD)自動計算晚數
 */
export function calcNightsFromDates(checkIn: string, checkOut: string): number {
  const a = checkIn.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const b = checkOut.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!a || !b) return 0;
  const t1 = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const t2 = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  const diffDays = Math.round((t2 - t1) / 86400000);
  return diffDays > 0 ? diffDays : 0;
}

/**
 * 按毫子精確比例分配(總和精確等於 totalCents)
 */
function allocateCents(totalCents: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0 || totalCents <= 0) return new Array(n).fill(0);
  const totalW = weights.reduce((a, b) => a + b, 0);
  if (totalW <= 0) return new Array(n).fill(0);

  const raw = weights.map((w) => Math.floor((totalCents * w) / totalW));
  let rem = totalCents - raw.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n && rem > 0; i++) {
    if (weights[i] > 0) {
      raw[i] += 1;
      rem -= 1;
    }
  }
  return raw;
}

/**
 * 貪心演算法計算最少轉賬「邊個畀邊個」清單
 */
export function calcMinTransfers(
  balances: Array<{ id: string; name: string; netCents: number }>,
  fxMultiplier: number | null,
): SettlementTransfer[] {
  const debtors = balances
    .filter((b) => b.netCents < -1)
    .map((b) => ({ ...b, rem: -b.netCents }))
    .sort((a, b) => b.rem - a.rem);
  const creditors = balances
    .filter((b) => b.netCents > 1)
    .map((b) => ({ ...b, rem: b.netCents }))
    .sort((a, b) => b.rem - a.rem);

  const out: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const send = Math.min(d.rem, c.rem);
    if (send > 0) {
      const amount = round2(send / 100);
      out.push({
        fromId: d.id,
        fromName: d.name,
        toId: c.id,
        toName: c.name,
        amount,
        hkdAmount: fxMultiplier !== null ? round2(amount * fxMultiplier) : null,
      });
    }
    d.rem -= send;
    c.rem -= send;
    if (d.rem <= 1) i++;
    if (c.rem <= 1) j++;
  }
  return out;
}

export function formatOrigAmount(amount: number, code: string, fixed2 = false): string {
  const clean = (code || '').trim().toUpperCase();
  if (!clean || clean === 'HKD' || clean === 'HK$') {
    return formatHkdCents(Math.round(amount * 100), { fixed2 });
  }
  const decimals = clean === 'JPY' || clean === 'KRW' || clean === 'TWD' ? 0 : 2;
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount).toLocaleString('en-HK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${clean} ${abs}`;
}

function resolveFx(fx?: Partial<FxConfig>): {
  enabled: boolean;
  code: string;
  multiplier: number | null;
} {
  if (!fx?.enabled) return { enabled: false, code: 'HKD', multiplier: null };
  const code = (fx.currencyCode || '').trim().toUpperCase();
  const rate = nonNeg(fx.fxRate);
  const feePct = nonNeg(fx.cardFeePercent);
  if (!code || code === 'HKD' || rate <= 0) {
    return { enabled: false, code: code || 'HKD', multiplier: null };
  }
  return { enabled: true, code, multiplier: rate * (1 + feePct / 100) };
}

/**
 * 單房攤分(向下相容原有簽名)
 */
export function calcRoomSplit(
  totalAmount: number,
  members: RoomMember[],
  opts?: {
    roundingMode?: RoundingMode;
    extras?: Partial<SharedExtras>;
    fx?: Partial<FxConfig>;
  },
): RoomSplitResult {
  const safeTotal = nonNeg(totalAmount);
  return calcMultiRoomSplit({
    rooms: [{ id: '__single__', name: '住宿總額', totalAmount: safeTotal, nights: 1 }],
    members: (members || []).map((m) => ({ ...m, roomId: '__single__' })),
    extras: opts?.extras,
    roundingMode: opts?.roundingMode ?? 'exact',
    fx: opts?.fx,
  });
}

/**
 * 多房 + 共用早餐/稅費/按金 + 加床固定費 + 幫手畀住先結算 + 進位差額 + 外幣換算
 */
export function calcMultiRoomSplit(input: MultiRoomInput): RoomSplitResult {
  const roundingMode: RoundingMode = input.roundingMode === 'round1' ? 'round1' : 'exact';
  const fxInfo = resolveFx(input.fx);
  const members = input.members || [];
  const rooms = input.rooms || [];

  const breakfastCents = Math.round(nonNeg(input.extras?.breakfast) * 100);
  const taxCents = Math.round(nonNeg(input.extras?.taxes) * 100);
  const depositCents = Math.round(nonNeg(input.extras?.deposit) * 100);

  const normalized = members.map((m) => {
    const nights = nonNeg(m.nights);
    const weight = nonNeg(m.weight);
    const extraBedCents = Math.round(nonNeg(m.extraBedFee) * 100);
    const paidCents = Math.round(nonNeg(m.paidAmount) * 100);
    return {
      ...m,
      nights,
      weight,
      units: nights * weight,
      extraBedCents,
      paidCents,
      roomBaseCents: 0,
      breakfastCents: 0,
      taxCents: 0,
    };
  });

  const totalUnits = normalized.reduce((s, m) => s + m.units, 0);
  const roomOnlyCents = rooms.reduce((s, r) => s + Math.round(nonNeg(r.totalAmount) * 100), 0);
  const extraBedTotalCents = normalized.reduce((s, m) => s + m.extraBedCents, 0);
  const grandTotalCents = roomOnlyCents + extraBedTotalCents + breakfastCents + taxCents;

  if (normalized.length === 0 || totalUnits <= 0 || roomOnlyCents <= 0) {
    return {
      valid: false,
      totalAmount: round2(grandTotalCents / 100),
      roomOnlyTotal: round2(roomOnlyCents / 100),
      extraBedTotal: round2(extraBedTotalCents / 100),
      sharedBreakfastTotal: round2(breakfastCents / 100),
      sharedTaxTotal: round2(taxCents / 100),
      depositTotal: round2(depositCents / 100),
      totalUnits: 0,
      roundingMode,
      roundingDiff: 0,
      roundingAbsorberName: '',
      totalPaidAmount: 0,
      paidDiff: 0,
      paidStatus: 'none',
      roomBreakdowns: [],
      nightMismatchWarnings: [],
      shares: normalized.map((m) => ({
        id: m.id,
        name: m.name,
        nights: m.nights,
        weight: m.weight,
        units: round2(m.units),
        shareAmount: 0,
        exactShareAmount: 0,
        roomBaseAmount: 0,
        extraBedFee: round2(m.extraBedCents / 100),
        sharedBreakfastAmount: 0,
        sharedTaxAmount: 0,
        paidAmount: round2(m.paidCents / 100),
        netAmount: 0,
        hkdShareAmount: null,
        hkdNetAmount: null,
      })),
      transfers: [],
      sumCheck: 0,
      exactSumCheck: 0,
      fxEnabled: fxInfo.enabled,
      currencyCode: fxInfo.code,
      fxMultiplier: fxInfo.multiplier ?? 1,
    };
  }

  // 1) Allocate each room's cost among members assigned to that room (or all members if single room)
  const roomBreakdowns: RoomBreakdown[] = [];
  const nightMismatchWarnings: string[] = [];
  const isMultiRoom = rooms.length > 1 || (rooms[0] && rooms[0].id !== '__single__');

  rooms.forEach((room) => {
    const rCents = Math.round(nonNeg(room.totalAmount) * 100);
    if (rCents <= 0) return;
    let groupIdx = normalized
      .map((m, idx) => (m.roomId === room.id ? idx : -1))
      .filter((idx) => idx >= 0);
    if (groupIdx.length === 0) {
      if (rooms.length === 1) {
        groupIdx = normalized.map((_, idx) => idx);
      } else {
        return;
      }
    }
    const roomUnits = round2(groupIdx.reduce((s, idx) => s + normalized[idx].units, 0));
    const alloc = allocateCents(
      rCents,
      groupIdx.map((idx) => normalized[idx].units),
    );
    const allocations: RoomAllocationDetail[] = [];
    groupIdx.forEach((idx, k) => {
      const m = normalized[idx];
      m.roomBaseCents += alloc[k];
      allocations.push({
        memberId: m.id,
        memberName: m.name,
        nights: m.nights,
        weight: m.weight,
        units: round2(m.units),
        amount: round2(alloc[k] / 100),
      });
      if (isMultiRoom && nonNeg(room.nights) > 0 && m.nights !== room.nights) {
        nightMismatchWarnings.push(
          `${m.name}填咗${m.nights}晚，同「${room.name}」設定${room.nights}晚唔一致，請確認是否提早走或遲到。`,
        );
      }
    });
    roomBreakdowns.push({
      roomId: room.id,
      roomName: room.name,
      roomTotal: round2(rCents / 100),
      roomNights: nonNeg(room.nights),
      roomUnits,
      allocations,
      subtotalCheck: round2(alloc.reduce((a, b) => a + b, 0) / 100),
    });
  });

  // 2) Allocate shared breakfast by nights
  const bfAlloc = allocateCents(
    breakfastCents,
    normalized.map((m) => m.nights),
  );
  // 3) Allocate shared taxes by room base share
  const taxAlloc = allocateCents(
    taxCents,
    normalized.map((m) => m.roomBaseCents || m.units),
  );

  // Determine rounding absorber (member who paid the most, else first member)
  let absorberIdx = 0;
  let maxPaid = -1;
  normalized.forEach((m, idx) => {
    if (m.paidCents > maxPaid) {
      maxPaid = m.paidCents;
      absorberIdx = idx;
    }
  });

  const exactCentsArr = normalized.map(
    (m, idx) => m.roomBaseCents + m.extraBedCents + bfAlloc[idx] + taxAlloc[idx],
  );
  const exactSumCents = exactCentsArr.reduce((a, b) => a + b, 0);

  // Apply rounding mode (round1: round up payable to nearest $1 = 100 cents for non-absorbers,
  // absorber absorbs the rounding difference so sumCheck matches totalAmount cleanly!)
  let finalCentsArr: number[];
  let roundingDiffCents = 0;
  if (roundingMode === 'round1' && !fxInfo.enabled) {
    finalCentsArr = exactCentsArr.map((c, idx) => {
      if (idx === absorberIdx || c <= 0) return c;
      return Math.ceil(c / 100) * 100;
    });
    const nonAbsorberDiff = finalCentsArr.reduce(
      (sum, c, idx) => (idx === absorberIdx ? sum : sum + (c - exactCentsArr[idx])),
      0,
    );
    // Absorber keeps the rounding gain/difference so the total always balances 100%
    roundingDiffCents = nonAbsorberDiff;
    finalCentsArr[absorberIdx] = exactSumCents - finalCentsArr.reduce((s, c, i) => (i === absorberIdx ? s : s + c), 0);
  } else {
    finalCentsArr = [...exactCentsArr];
  }

  const shares: RoomMemberShare[] = normalized.map((m, idx) => {
    const shareCents = finalCentsArr[idx];
    const netCents = m.paidCents - shareCents;
    const shareAmount = round2(shareCents / 100);
    const netAmount = round2(netCents / 100);
    return {
      id: m.id,
      name: m.name,
      nights: m.nights,
      weight: m.weight,
      units: round2(m.units),
      shareAmount,
      exactShareAmount: round2(exactCentsArr[idx] / 100),
      roomBaseAmount: round2(m.roomBaseCents / 100),
      extraBedFee: round2(m.extraBedCents / 100),
      sharedBreakfastAmount: round2(bfAlloc[idx] / 100),
      sharedTaxAmount: round2(taxAlloc[idx] / 100),
      paidAmount: round2(m.paidCents / 100),
      netAmount,
      hkdShareAmount: fxInfo.multiplier !== null ? round2(shareAmount * fxInfo.multiplier) : null,
      hkdNetAmount: fxInfo.multiplier !== null ? round2(netAmount * fxInfo.multiplier) : null,
    };
  });

  // Compute minimum transfers only when someone actually paid
  const totalPaidCents = normalized.reduce((s, m) => s + m.paidCents, 0);
  const paidDiffCents = totalPaidCents - exactSumCents;
  let paidStatus: PaidStatus = 'none';
  if (totalPaidCents > 0) {
    if (paidDiffCents < -1) paidStatus = 'underpaid';
    else if (paidDiffCents > 1) paidStatus = 'overpaid';
    else paidStatus = 'matched';
  }

  const transfers =
    totalPaidCents > 0
      ? calcMinTransfers(
          normalized.map((m, idx) => ({
            id: m.id,
            name: m.name,
            netCents: m.paidCents - finalCentsArr[idx],
          })),
          fxInfo.multiplier,
        )
      : [];

  return {
    valid: true,
    totalAmount: round2(exactSumCents / 100),
    roomOnlyTotal: round2(roomOnlyCents / 100),
    extraBedTotal: round2(extraBedTotalCents / 100),
    sharedBreakfastTotal: round2(breakfastCents / 100),
    sharedTaxTotal: round2(taxCents / 100),
    depositTotal: round2(depositCents / 100),
    totalUnits: round2(totalUnits),
    roundingMode,
    roundingDiff: round2(roundingDiffCents / 100),
    roundingAbsorberName: normalized[absorberIdx]?.name || '',
    totalPaidAmount: round2(totalPaidCents / 100),
    paidDiff: round2(paidDiffCents / 100),
    paidStatus,
    roomBreakdowns,
    nightMismatchWarnings,
    shares,
    transfers,
    sumCheck: round2(finalCentsArr.reduce((a, b) => a + b, 0) / 100),
    exactSumCheck: round2(exactSumCents / 100),
    fxEnabled: fxInfo.enabled,
    currencyCode: fxInfo.code,
    fxMultiplier: fxInfo.multiplier ?? 1,
  };
}

/**
 * 產生乾淨分享/複製摘要(絕對唔包收款人/FPS/PayMe/電話等私隱資料)
 */
export function buildRoomSplitSummary(res: RoomSplitResult): string {
  const fixed2 = res.roundingMode === 'exact';
  const fmt = (n: number) => formatOrigAmount(n, res.fxEnabled ? res.currencyCode : 'HKD', fixed2);
  const lines = [`【夾酒店房錢明細(總額${fmt(res.totalAmount)})】`];
  res.shares.forEach((s) => {
    const hkdPart =
      res.fxEnabled && s.hkdShareAmount !== null
        ? `(約${formatHkdCents(Math.round(s.hkdShareAmount * 100), { fixed2: true })})`
        : '';
    const extraPart = s.extraBedFee > 0 ? `+加床${fmt(s.extraBedFee)}` : '';
    lines.push(`•${s.name}(${s.nights}晚x比重${s.weight}${extraPart}):${fmt(s.shareAmount)}${hkdPart}`);
  });
  if (res.roundingMode === 'round1' && res.roundingDiff > 0) {
    lines.push(`(已進位至$1，差額${fmt(res.roundingDiff)}由${res.roundingAbsorberName}吸收，總核對${fmt(res.sumCheck)})`);
  }
  if (res.transfers.length > 0) {
    lines.push('【建議最少轉賬】');
    res.transfers.forEach((t) => {
      const hkdT =
        res.fxEnabled && t.hkdAmount !== null
          ? `(約${formatHkdCents(Math.round(t.hkdAmount * 100), { fixed2: true })})`
          : '';
      lines.push(`•${t.fromName} → ${t.toName}：${fmt(t.amount)}${hkdT}`);
    });
  }
  if (res.paidStatus === 'underpaid') {
    lines.push(`⚠️未結清：尚欠幫手畀住先${fmt(Math.abs(res.paidDiff))}(總額${fmt(res.totalAmount)}，已填幫手畀住先${fmt(res.totalPaidAmount)})。`);
  } else if (res.paidStatus === 'overpaid') {
    lines.push(`⚠️請核對：已填幫手畀住先多過總額${fmt(res.paidDiff)}(總額${fmt(res.totalAmount)}，已填幫手畀住先${fmt(res.totalPaidAmount)})。`);
  }
  if (res.depositTotal > 0) {
    lines.push(`註：按金預授權${fmt(res.depositTotal)}獨立記錄，未計入上述總額。`);
  }
  return lines.join('\n');
}

/**
 * 產生「點計出嚟？」同「數學步驟」(多房必須逐房分開計算，等式左右嚴格相等)
 */
export function buildCalcStepsContent(res: RoomSplitResult): {
  keyLine: string;
  plain: string;
  math: string;
} {
  const fixed2 = res.roundingMode === 'exact';
  const fmt = (n: number) => formatOrigAmount(n, res.fxEnabled ? res.currencyCode : 'HKD', fixed2);
  const isMulti = res.roomBreakdowns.length > 1 || (res.roomBreakdowns[0] && res.roomBreakdowns[0].roomId !== '__single__');
  const roundLabel = res.roundingMode === 'round1' ? '向上進位至$1' : '精確至仙(不進位)';
  const nonZeroCount = res.shares.filter((s) => Math.abs(s.netAmount) > 0.005).length;

  const paidLines = res.shares.map((s) => `  • ${s.name}已付=${fmt(s.paidAmount)}`).join('\n');
  const paidSumExpr = res.shares.map((s) => fmt(s.paidAmount)).join('+');
  const paidTotal = Number(res.shares.reduce((sum, s) => sum + s.paidAmount, 0).toFixed(2));
  const netLines = res.shares.map((s) => {
    const tag = s.netAmount > 0.005 ? '應收' : s.netAmount < -0.005 ? '應畀' : '已平';
    const sign = s.netAmount > 0.005 ? `+${fmt(s.netAmount)}` : s.netAmount < -0.005 ? `−${fmt(Math.abs(s.netAmount))}` : fmt(0);
    return `  • ${s.name}：已付${fmt(s.paidAmount)}−應攤分${fmt(s.shareAmount)}=${sign}(${tag})`;
  }).join('\n');

  const rem: Record<string, number> = {};
  res.shares.forEach((s) => { rem[s.id] = s.netAmount; });
  const txTotal = Number(res.transfers.reduce((sum, t) => sum + t.amount, 0).toFixed(2));
  const txTotalExpr = res.transfers.length >= 2
    ? `${res.transfers.map((t) => fmt(t.amount)).join('+')}=${fmt(txTotal)}`
    : res.transfers.length === 1
      ? fmt(txTotal)
      : fmt(0);
  const netSumExpr = res.shares
    .map((s) => (s.netAmount >= 0 ? `+${fmt(s.netAmount)}` : `−${fmt(Math.abs(s.netAmount))}`))
    .join('');
  const netTotalVal = Number(res.shares.reduce((sum, s) => sum + s.netAmount, 0).toFixed(2));
  const pairLines = res.transfers.length === 0
    ? '  • 全部人已結清或未輸入已付，無須配對'
    : res.transfers.map((t, idx) => {
        const bf = rem[t.fromId] ?? 0;
        const bt = rem[t.toId] ?? 0;
        rem[t.fromId] = Number((bf + t.amount).toFixed(2));
        rem[t.toId] = Number((bt - t.amount).toFixed(2));
        return (
          `  ${idx + 1}. ${t.fromName}→${t.toName}${fmt(t.amount)}\n` +
          `     ${t.fromName}餘欠：${fmt(Math.abs(bf))}−${fmt(t.amount)}=${fmt(Math.abs(rem[t.fromId]))}\n` +
          `     ${t.toName}餘收：${fmt(Math.max(0, bt))}−${fmt(t.amount)}=${fmt(Math.max(0, rem[t.toId]))}`
        );
      }).join('\n');
  const proofNote = nonZeroCount === 0
    ? '非零淨額人數=0，無須轉賬。'
    : `非零淨額人數n=${nonZeroCount}人，每筆最少結清1人，故最多只需n−1=${nonZeroCount - 1}筆(今次實配${res.transfers.length}筆)。`;
  const txSummary = res.transfers.length === 0
    ? '暫無轉賬建議'
    : `${res.transfers.map((t) => `${t.fromName}→${t.toName}${fmt(t.amount)}`).join('；')}(合共轉賬=${txTotalExpr})`;

  if (!isMulti) {
    const unitSumExpr = res.shares.map((s) => `${s.nights}×${s.weight}`).join('+');
    const totalUnits = Number(res.totalUnits.toFixed(2));
    const perUnit = totalUnits > 0 ? Number((res.roomOnlyTotal / totalUnits).toFixed(2)) : 0;
    const sharePlainLines = res.shares.map(
      (s) => `${s.name}：${s.nights}晚×${s.weight}=${Number(s.units.toFixed(2))}人晚 → ${fmt(s.shareAmount)}`,
    );
    const shareMathLines = res.shares.map(
      (s) => `  • ${s.name}=${res.roomOnlyTotal}×(${Number(s.units.toFixed(2))}÷${totalUnits})${s.extraBedFee > 0 ? `+加床${s.extraBedFee}` : ''}=${s.exactShareAmount}→${fmt(s.shareAmount)}`,
    );
    const finalSumExpr = res.shares.map((s) => fmt(s.shareAmount)).join('+');
    return {
      keyLine: `總額${fmt(res.totalAmount)}÷${totalUnits}總人晚，各人按「晚數×比重」攤分。`,
      plain:
        `總房費${fmt(res.roomOnlyTotal)}，全部人夾埋${totalUnits}個「人晚」單位。\n\n` +
        sharePlainLines.join('\n') +
        `\n\n尾數處理：${roundLabel}。\n總核對：${fmt(res.sumCheck)}。`,
      math:
        `已知條件：房費總額=${fmt(res.roomOnlyTotal)}、人數=${res.shares.length}人、尾數規則=${roundLabel}\n\n` +
        `公式：總人晚=Σ(晚數×比重)；每單位房費=房費÷總人晚；應攤分=進位(房費×個人人晚÷總人晚+額外項目)；淨額=已付−應攤分\n\n` +
        `1. 總人晚逐人加總：${unitSumExpr}=${totalUnits}人晚(每單位約${fmt(perUnit)})\n\n` +
        `2. 個人應攤分與尾數處理：\n${shareMathLines.join('\n')}\n\n` +
        `3. 已付彙總：\n${paidLines}\n  • Σ已付=${paidSumExpr}=${fmt(paidTotal)}\n\n` +
        `4. 各人淨額：\n${netLines}\n\n` +
        `5. 轉賬配對規則與餘額遞減：\n  • 規則：最高應畀配最高應收，金額=min(餘欠,餘收)\n${pairLines}\n  • 最少筆數證明：${proofNote}\n\n` +
        `核對：Σ精確應付=${res.exactSumCheck}；Σ最終應付=${finalSumExpr}=${fmt(res.sumCheck)}；淨額總和=${netSumExpr}=${fmt(netTotalVal)}${res.roundingMode === 'round1' && res.roundingDiff > 0 ? `(進位差額${res.roundingDiff}由${res.roundingAbsorberName}吸收)` : ''}\n\n` +
        `結果：${txSummary}`,
    };
  }

  const plainParts: string[] = ['多房模式按每間房獨立攤分(每房成員只攤分該房房費)：'];
  const mathParts: string[] = [
    `已知條件：房間數=${res.roomBreakdowns.length}間、總人數=${res.shares.length}人、尾數規則=${roundLabel}`,
    '',
    `公式：該房總人晚=Σ該房成員(晚數×比重)；個人房費=該房房費×(個人人晚÷該房總人晚)；淨額=已付−應攤分`,
    '',
  ];

  res.roomBreakdowns.forEach((rb) => {
    const rbUnitExpr = rb.allocations.map((a) => `${a.nights}×${a.weight}`).join('+');
    plainParts.push(`•${rb.roomName}(${fmt(rb.roomTotal)}，${rb.roomUnits}人晚)：`);
    mathParts.push(`【${rb.roomName}】房費=${rb.roomTotal}，該房總人晚=${rbUnitExpr}=${rb.roomUnits}`);
    rb.allocations.forEach((a) => {
      plainParts.push(`  - ${a.memberName}：${a.nights}晚×${a.weight}=${a.units}人晚 → ${fmt(a.amount)}`);
      mathParts.push(`  • ${a.memberName}=${rb.roomTotal}×(${a.units}÷${rb.roomUnits})=${a.amount}`);
    });
    const sumExpr = rb.allocations.map((a) => a.amount).join('+');
    mathParts.push(`  小計核對：${sumExpr}=${rb.subtotalCheck}`);
    mathParts.push('');
  });

  if (res.extraBedTotal > 0 || res.sharedBreakfastTotal > 0 || res.sharedTaxTotal > 0) {
    const extras: string[] = [];
    if (res.extraBedTotal > 0) extras.push(`加床固定費${fmt(res.extraBedTotal)}`);
    if (res.sharedBreakfastTotal > 0) extras.push(`共用早餐${fmt(res.sharedBreakfastTotal)}(按晚數分)`);
    if (res.sharedTaxTotal > 0) extras.push(`共用稅費${fmt(res.sharedTaxTotal)}(按房費比例分)`);
    plainParts.push(`•另加：${extras.join('、')}`);
    mathParts.push(`另加(額外收費)：加床=${res.extraBedTotal}+早餐=${res.sharedBreakfastTotal}+稅費=${res.sharedTaxTotal}`);
    mathParts.push('');
  }

  const memberSum = res.shares.map((s) => s.exactShareAmount).join('+');
  const finalSum = res.shares.map((s) => fmt(s.shareAmount)).join('+');
  plainParts.push(`總核對：${fmt(res.sumCheck)}。`);
  mathParts.push(`已付彙總：\n${paidLines}\n  • Σ已付=${paidSumExpr}=${fmt(paidTotal)}`);
  mathParts.push('');
  mathParts.push(`各人淨額：\n${netLines}`);
  mathParts.push('');
  mathParts.push(`轉賬配對規則與餘額遞減：\n  • 規則：最高應畀配最高應收，金額=min(餘欠,餘收)\n${pairLines}\n  • 最少筆數證明：${proofNote}`);
  mathParts.push('');
  mathParts.push(`核對：Σ精確應付=${memberSum}=${res.exactSumCheck}；Σ最終應付=${finalSum}=${fmt(res.sumCheck)}；淨額總和=${netSumExpr}=${fmt(netTotalVal)}`);
  if (res.roundingMode === 'round1' && res.roundingDiff > 0) {
    mathParts.push(`尾數處理：進位至$1差額${res.roundingDiff}由${res.roundingAbsorberName}吸收`);
  }
  mathParts.push('');
  mathParts.push(`結果：${txSummary}`);

  return {
    keyLine: `逐房獨立攤分(共${res.roomBreakdowns.length}間房)，總額核對${fmt(res.sumCheck)}。`,
    plain: plainParts.join('\n'),
    math: mathParts.join('\n'),
  };
}

/**
 * 逐人WhatsApp追數訊息(只供本機手動複製傳畀朋友，唔入公開分享連結)
 */
export function buildPersonWhatsAppMessage(
  share: RoomMemberShare,
  res: RoomSplitResult,
  payee: Partial<PayeeInfo>,
  transferOut?: SettlementTransfer[],
): string {
  const fixed2 = res.roundingMode === 'exact';
  const fmt = (n: number) => formatOrigAmount(n, res.fxEnabled ? res.currencyCode : 'HKD', fixed2);
  const hotelLabel = payee.hotelName?.trim() || '酒店';
  const dateLabel =
    payee.checkIn && payee.checkOut
      ? `(${formatUkDate(payee.checkIn)}至${formatUkDate(payee.checkOut)})`
      : '';
  const hkdPart =
    res.fxEnabled && share.hkdShareAmount !== null
      ? `(約${formatHkdCents(Math.round(share.hkdShareAmount * 100), { fixed2: true })})`
      : '';

  const lines = [
    `${share.name}你好，今次${hotelLabel}${dateLabel}房錢明細：`,
    `•入住：${share.nights}晚x比重${share.weight}`,
    `•應付房費：${fmt(share.shareAmount)}${hkdPart}`,
  ];
  if (share.paidAmount > 0) {
    lines.push(`•已幫手畀住先：${fmt(share.paidAmount)}`);
  }

  const owes = (transferOut || []).filter((t) => t.fromId === share.id);
  if (owes.length > 0) {
    owes.forEach((t) => {
      const hkdT =
        res.fxEnabled && t.hkdAmount !== null
          ? `(約${formatHkdCents(Math.round(t.hkdAmount * 100), { fixed2: true })})`
          : '';
      lines.push(`•請轉賬畀${t.toName}：${fmt(t.amount)}${hkdT}`);
    });
  } else if (share.netAmount > 0) {
    lines.push(`•淨額：應收${fmt(share.netAmount)}`);
  }

  if (res.paidStatus === 'underpaid') {
    lines.push(`⚠️未結清：尚欠幫手畀住先${fmt(Math.abs(res.paidDiff))}，總額仍未完全對數。`);
  } else if (res.paidStatus === 'overpaid') {
    lines.push(`⚠️請核對：已填幫手畀住先多過總額${fmt(res.paidDiff)}。`);
  }

  const payLines: string[] = [];
  if (payee.payeeName?.trim()) payLines.push(`收款人：${payee.payeeName.trim()}`);
  if (payee.fpsInfo?.trim()) payLines.push(`FPS：${payee.fpsInfo.trim()}`);
  if (payee.paymeInfo?.trim()) payLines.push(`PayMe：${payee.paymeInfo.trim()}`);
  if (payLines.length > 0) {
    lines.push('【收款資料】');
    lines.push(...payLines);
  }
  lines.push('轉咗話我知，唔該！');
  return lines.join('\n');
}
