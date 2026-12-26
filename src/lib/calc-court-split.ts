import { formatHkdCents } from './currency';
import { buildResultShareText } from './share';

export type CourtSplitMode = 'equal' | 'prorated';
export type CourtRoundingMode = 'none' | 'ceil-0.1' | 'ceil-1' | 'ceil-5';

export interface CourtSplitInput {
  courtFee: number;
  ballFee: number;
  extraFee: number;
  players: number;
  rounding: CourtRoundingMode;
}

export interface CourtSplitErrors {
  courtFee?: string;
  ballFee?: string;
  extraFee?: string;
  players?: string;
  totalHours?: string;
  entries?: string;
}

export interface CourtSplitResult {
  valid: boolean;
  error?: string;
  errors: CourtSplitErrors;
  courtFeeCents: number;
  ballFeeCents: number;
  extraFeeCents: number;
  totalCents: number;
  players: number;
  perPlayerCents: number;
  collectedTotalCents: number;
  diffCents: number;
  courtFee: number;
  ballFee: number;
  extraFee: number;
  total: number;
  perPlayer: number;
  collectedTotal: number;
  diff: number;
  rounding: CourtRoundingMode;
  diffNote: string;
}

export interface ProratedPlayerInput {
  id?: string;
  name?: string;
  hours: number;
}

export interface ProratedPlayerResult {
  id: string;
  name: string;
  hours: number;
  amountCents: number;
  amount: number;
  error?: string;
}

export interface ProratedSplitResult {
  valid: boolean;
  error?: string;
  errors: CourtSplitErrors;
  courtFeeCents: number;
  ballFeeCents: number;
  extraFeeCents: number;
  totalCents: number;
  totalHours: number;
  sumPlayerHours: number;
  players: ProratedPlayerResult[];
  collectedTotalCents: number;
  diffCents: number;
  rounding: CourtRoundingMode;
  diffNote: string;
}

export function formatCourtMoney(cents: number, rounding: CourtRoundingMode): string {
  return formatHkdCents(cents, { fixed2: rounding === 'none' });
}

export function roundingLabel(rounding: CourtRoundingMode): string {
  if (rounding === 'none') return '精確至仙';
  if (rounding === 'ceil-0.1') return '進位至$0.1';
  if (rounding === 'ceil-5') return '進位至$5';
  return '進位至$1';
}

function roundPerPlayerCents(rawCents: number, rounding: CourtRoundingMode): number {
  const eps = 1e-9;
  if (rounding === 'ceil-0.1') {
    return Math.ceil((rawCents - eps) / 10) * 10;
  }
  if (rounding === 'ceil-1') {
    return Math.ceil((rawCents - eps) / 100) * 100;
  }
  if (rounding === 'ceil-5') {
    return Math.ceil((rawCents - eps) / 500) * 500;
  }
  return Math.round(rawCents);
}

export function buildDiffNote(diffCents: number, rounding: CourtRoundingMode): string {
  if (diffCents === 0) {
    return '剛好平分，無尾數差額';
  }
  const absFormatted = formatCourtMoney(Math.abs(diffCents), rounding);
  if (diffCents > 0) {
    if (rounding === 'none') {
      return `尾數多收${absFormatted}(建議由搞手/付款人微調)`;
    }
    return `進位後共多收${absFormatted}(建議留作下場波錢/買水，或由搞手處理)`;
  }
  return `尾數少收${absFormatted}(建議由搞手/付款人補回或微調)`;
}

function validateFees(
  courtFee: number,
  ballFee: number,
  extraFee: number
): { errors: CourtSplitErrors; courtFeeCents: number; ballFeeCents: number; extraFeeCents: number } {
  const errors: CourtSplitErrors = {};
  if (!Number.isFinite(courtFee) || courtFee < 0) errors.courtFee = '場租唔可以係負數或空白';
  if (!Number.isFinite(ballFee) || ballFee < 0) errors.ballFee = '波錢唔可以係負數或空白';
  if (!Number.isFinite(extraFee) || extraFee < 0) errors.extraFee = '雜費唔可以係負數或空白';

  return {
    errors,
    courtFeeCents: Number.isFinite(courtFee) && courtFee >= 0 ? Math.round(courtFee * 100) : 0,
    ballFeeCents: Number.isFinite(ballFee) && ballFee >= 0 ? Math.round(ballFee * 100) : 0,
    extraFeeCents: Number.isFinite(extraFee) && extraFee >= 0 ? Math.round(extraFee * 100) : 0,
  };
}

/**
 * 全員均分模式：嚴格驗證人數必須為正整數、金額唔可為負數或空白
 */
export function calcCourtSplit(input: CourtSplitInput): CourtSplitResult {
  const { errors, courtFeeCents, ballFeeCents, extraFeeCents } = validateFees(
    input.courtFee,
    input.ballFee,
    input.extraFee
  );

  if (
    !Number.isFinite(input.players) ||
    input.players < 1 ||
    !Number.isInteger(input.players)
  ) {
    errors.players = '參與人數必須係正整數(至少1人)';
  }

  const errList = Object.values(errors).filter(Boolean);
  if (errList.length > 0) {
    return {
      valid: false,
      error: errList.join('；'),
      errors,
      courtFeeCents,
      ballFeeCents,
      extraFeeCents,
      totalCents: 0,
      players: 0,
      perPlayerCents: 0,
      collectedTotalCents: 0,
      diffCents: 0,
      courtFee: courtFeeCents / 100,
      ballFee: ballFeeCents / 100,
      extraFee: extraFeeCents / 100,
      total: 0,
      perPlayer: 0,
      collectedTotal: 0,
      diff: 0,
      rounding: input.rounding,
      diffNote: '',
    };
  }

  const totalCents = courtFeeCents + ballFeeCents + extraFeeCents;
  const players = input.players;
  const rawShareCents = totalCents / players;
  const perPlayerCents = roundPerPlayerCents(rawShareCents, input.rounding);
  const collectedTotalCents = perPlayerCents * players;
  const diffCents = collectedTotalCents - totalCents;

  return {
    valid: true,
    errors: {},
    courtFeeCents,
    ballFeeCents,
    extraFeeCents,
    totalCents,
    players,
    perPlayerCents,
    collectedTotalCents,
    diffCents,
    courtFee: courtFeeCents / 100,
    ballFee: ballFeeCents / 100,
    extraFee: extraFeeCents / 100,
    total: totalCents / 100,
    perPlayer: perPlayerCents / 100,
    collectedTotal: collectedTotalCents / 100,
    diff: diffCents / 100,
    rounding: input.rounding,
    diffNote: buildDiffNote(diffCents, input.rounding),
  };
}

/**
 * 遲到早走模式：按各人實際參與時數比例分攤總開支
 * 參與時數必須介乎 0 至總時數之間
 */
export function calcProratedCourtSplit(opts: {
  courtFee: number;
  ballFee: number;
  extraFee: number;
  totalHours: number;
  players: ProratedPlayerInput[];
  rounding: CourtRoundingMode;
}): ProratedSplitResult {
  const { errors, courtFeeCents, ballFeeCents, extraFeeCents } = validateFees(
    opts.courtFee,
    opts.ballFee,
    opts.extraFee
  );

  if (!Number.isFinite(opts.totalHours) || opts.totalHours <= 0) {
    errors.totalHours = '總時數必須大於0小時';
  }

  if (opts.players.length < 1) {
    errors.entries = '請至少保留1位參加者';
  }

  const playerResults: ProratedPlayerResult[] = opts.players.map((p, idx) => {
    const id = p.id ?? `p-${idx + 1}`;
    const name = (p.name ?? '').trim() || `波友${idx + 1}`;
    let error: string | undefined;

    if (!Number.isFinite(p.hours) || p.hours < 0) {
      error = `${name}參與時數唔可以係負數或空白`;
    } else if (Number.isFinite(opts.totalHours) && opts.totalHours > 0 && p.hours > opts.totalHours + 1e-6) {
      error = `${name}參與時數唔可以大過總時數(${opts.totalHours}小時)`;
    }

    return { id, name, hours: Number.isFinite(p.hours) ? p.hours : 0, amountCents: 0, amount: 0, error };
  });

  const playerErrors = playerResults.map((p) => p.error).filter(Boolean) as string[];
  const sumPlayerHours = playerResults.reduce((s, p) => s + (p.error ? 0 : p.hours), 0);

  if (playerErrors.length === 0 && opts.players.length > 0 && sumPlayerHours <= 0) {
    errors.entries = '全員總參與時數必須大於0小時';
  }

  const errList = [...Object.values(errors).filter(Boolean), ...playerErrors] as string[];
  if (errList.length > 0) {
    return {
      valid: false,
      error: errList.join('；'),
      errors,
      courtFeeCents,
      ballFeeCents,
      extraFeeCents,
      totalCents: 0,
      totalHours: opts.totalHours,
      sumPlayerHours: 0,
      players: playerResults,
      collectedTotalCents: 0,
      diffCents: 0,
      rounding: opts.rounding,
      diffNote: '',
    };
  }

  const totalCents = courtFeeCents + ballFeeCents + extraFeeCents;
  const computedPlayers = playerResults.map((p) => {
    const rawShareCents = (totalCents * p.hours) / sumPlayerHours;
    const amountCents = p.hours === 0 ? 0 : roundPerPlayerCents(rawShareCents, opts.rounding);
    return {
      ...p,
      amountCents,
      amount: amountCents / 100,
    };
  });

  const collectedTotalCents = computedPlayers.reduce((s, p) => s + p.amountCents, 0);
  const diffCents = collectedTotalCents - totalCents;

  return {
    valid: true,
    errors: {},
    courtFeeCents,
    ballFeeCents,
    extraFeeCents,
    totalCents,
    totalHours: opts.totalHours,
    sumPlayerHours: Math.round(sumPlayerHours * 100) / 100,
    players: computedPlayers,
    collectedTotalCents,
    diffCents,
    rounding: opts.rounding,
    diffNote: buildDiffNote(diffCents, opts.rounding),
  };
}

export function buildCourtSplitSummary(result: CourtSplitResult): string {
  if (!result.valid) return '';
  const r = result.rounding;
  const lines = [
    '【打波夾錢明細】',
    `場租：${formatCourtMoney(result.courtFeeCents, r)}`,
    `波錢：${formatCourtMoney(result.ballFeeCents, r)}`,
  ];
  if (result.extraFeeCents > 0) {
    lines.push(`雜費：${formatCourtMoney(result.extraFeeCents, r)}`);
  }
  lines.push(`總開支：${formatCourtMoney(result.totalCents, r)}`);
  lines.push(`人數：${result.players}位`);
  lines.push(`每人夾：${formatCourtMoney(result.perPlayerCents, r)}`);
  lines.push(`總共收回：${formatCourtMoney(result.collectedTotalCents, r)}`);
  if (result.diffCents !== 0) {
    const sign = result.diffCents > 0 ? '+' : '';
    lines.push(`尾數處理(${roundingLabel(r)})：${sign}${formatCourtMoney(result.diffCents, r)}，${result.diffNote}`);
  } else {
    lines.push('尾數處理：剛好平分，無尾數差額');
  }
  return lines.join('\n');
}

export function buildProratedCourtSummary(result: ProratedSplitResult): string {
  if (!result.valid) return '';
  const r = result.rounding;
  const lines = [
    '【打波夾錢明細(按時數比例)】',
    `場租：${formatCourtMoney(result.courtFeeCents, r)}`,
    `波錢：${formatCourtMoney(result.ballFeeCents, r)}`,
  ];
  if (result.extraFeeCents > 0) {
    lines.push(`雜費：${formatCourtMoney(result.extraFeeCents, r)}`);
  }
  lines.push(`總開支：${formatCourtMoney(result.totalCents, r)}(總時數${result.totalHours}小時)`);
  lines.push('每人應夾：');
  for (const p of result.players) {
    lines.push(`- ${p.name}(${p.hours}小時)：${formatCourtMoney(p.amountCents, r)}`);
  }
  lines.push(`總共收回：${formatCourtMoney(result.collectedTotalCents, r)}`);
  if (result.diffCents !== 0) {
    const sign = result.diffCents > 0 ? '+' : '';
    lines.push(`尾數處理(${roundingLabel(r)})：${sign}${formatCourtMoney(result.diffCents, r)}，${result.diffNote}`);
  } else {
    lines.push('尾數處理：剛好平分，無尾數差額');
  }
  return lines.join('\n');
}

export function buildCourtShareText(cleanSummary: string): string {
  if (!cleanSummary) return '';
  return buildResultShareText({
    icon: '🏸',
    title: '打波場租與波錢分帳機',
    resultText: cleanSummary,
    cta: '你都計吓打波夾幾錢：',
    slug: 'court-split',
    url: '/tools/court-split/',
  });
}
