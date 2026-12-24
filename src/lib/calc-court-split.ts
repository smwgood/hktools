import type { RoundingMode } from './calc-split-bill';
import { formatMoney } from './calc-split-bill';

export interface CourtSplitInput {
  courtFee: number; // 場租總額（港元）
  ballFee: number; // 波錢／羽毛球費用（港元）
  extraFee: number; // 其他雜費（例如飲品、泊車）（港元）
  players: number; // 參與人數
  rounding: RoundingMode; // 每位尾數進位
}

export interface CourtSplitResult {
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
}

function toSafeCents(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100);
}

function toSafePlayers(players: number): number {
  if (!Number.isFinite(players) || players < 1) return 1;
  return Math.floor(players);
}

/**
 * 打波場租與波錢分帳機
 * 全程以毫子（cents）整數運算，避免 JS 浮點數誤差
 */
export function calcCourtSplit(input: CourtSplitInput): CourtSplitResult {
  const courtFeeCents = toSafeCents(input.courtFee);
  const ballFeeCents = toSafeCents(input.ballFee);
  const extraFeeCents = toSafeCents(input.extraFee);
  const totalCents = courtFeeCents + ballFeeCents + extraFeeCents;
  const players = toSafePlayers(input.players);

  let perPlayerCents = Math.round(totalCents / players);
  if (input.rounding === 'ceil-1') {
    perPlayerCents = Math.ceil(totalCents / players / 100) * 100;
  } else if (input.rounding === 'ceil-5') {
    perPlayerCents = Math.ceil(totalCents / players / 500) * 500;
  }

  const collectedTotalCents = perPlayerCents * players;
  const diffCents = collectedTotalCents - totalCents;

  return {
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
  };
}

export function buildCourtSplitSummary(
  result: CourtSplitResult,
  rounding: RoundingMode
): string {
  const lines = [
    `【打波夾錢明細】`,
    `場租：${formatMoney(result.courtFee)}`,
  ];
  if (result.ballFee > 0) {
    lines.push(`波錢／裝備：${formatMoney(result.ballFee)}`);
  }
  if (result.extraFee > 0) {
    lines.push(`其他雜費：${formatMoney(result.extraFee)}`);
  }
  lines.push(`總費用：${formatMoney(result.total)}`);
  lines.push(`人數：${result.players} 位`);
  lines.push(`每人夾：${formatMoney(result.perPlayer)}`);
  if (rounding !== 'none' && result.diff !== 0) {
    const label = rounding === 'ceil-1' ? '進位至 $1' : '進位至 $5';
    lines.push(`尾數處理：${label}（差額 ${result.diff > 0 ? '+' : ''}${formatMoney(result.diff)}）`);
  }
  return lines.join('\n');
}
