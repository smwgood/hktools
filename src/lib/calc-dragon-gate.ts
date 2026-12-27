/**
 * 「啤牌射龍門機會點計？」純前端趣味概率計算核心
 * 一副 52 張啤牌，A=1 最細、K=13 最大，每點 4 張
 * 唔係賭博工具：只計概率與長期平均期望值，唔提供任何落注建議
 */
import { buildResultShareText } from './share';

export const RANK_LABELS: Record<number, string> = {
  1: 'A',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
};

export const ALL_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

export interface DragonGateInput {
  cardA: number; // 1..13
  cardB: number; // 1..13
  /** 各點數(1..13)已額外出過嘅牌數(唔包今次兩張門牌)，可選 */
  seenByRank?: Record<number, number>;
  /** 進階：射入贏倍數(預設1，例子非標準玩法) */
  winMult?: number;
  /** 進階：中柱罰倍數(預設2，例子非標準玩法) */
  postPenalty?: number;
}

export interface DragonGateResult {
  valid: boolean;
  error?: string;
  low: number;
  high: number;
  lowLabel: string;
  highLabel: string;
  gapRanks: number; // 中間有幾多個點數可射入
  remainingTotal: number;
  winCards: number;
  postCards: number;
  missCards: number;
  winPct: number; // 1 decimal max
  postPct: number;
  missPct: number;
  winPctText: string;
  postPctText: string;
  missPctText: string;
  comment: string;
  ev: number; // 長期平均期望值(單位倍數)
  evText: string;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareText: string;
}

const SLUG = 'shoot-the-dragon-gate';
const TOOL_TITLE = '啤牌射龍門機會點計？';

/** 整數百分比唔顯示小數位（例：48%）；非整數先顯示一位小數（例：12.5%） */
export function formatPctClean(n: number): string {
  const r = Math.round(n * 10) / 10;
  if (Math.abs(r - Math.round(r)) < 1e-9) return `${Math.round(r)}%`;
  return `${r.toFixed(1)}%`;
}

/** 將三個非負計數轉成最多 1 位小數百分比，嚴格保證加埋等於 100 */
export function splitPercentagesExact100(a: number, b: number, c: number): [number, number, number] {
  const total = a + b + c;
  if (total <= 0) return [0, 0, 0];
  const raws = [
    (a * 1000) / total,
    (b * 1000) / total,
    (c * 1000) / total,
  ];
  const floors = raws.map((x) => Math.floor(x));
  const rem = 1000 - (floors[0] + floors[1] + floors[2]);
  const order = [0, 1, 2].sort((i, j) => (raws[j] - floors[j]) - (raws[i] - floors[i]));
  for (let k = 0; k < rem; k++) {
    floors[order[k % 3]] += 1;
  }
  return [floors[0] / 10, floors[1] / 10, floors[2] / 10];
}

export function nextSeenCount(current: number, max = 4): number {
  const safeMax = Number.isInteger(max) && max >= 0 ? max : 4;
  if (!Number.isFinite(current) || current < 0) return 0;
  const cur = Math.floor(current);
  return cur >= safeMax ? 0 : cur + 1;
}

export function getDragonGateComment(gapRanks: number, winPct: number): string {
  if (gapRanks <= 0) return '完全無縫，兩隻牌相鄰無得射';
  if (winPct <= 0) return '射入牌已經出哂，射入機會係0%';
  if (winPct < 20) return '門非常窄，中柱同出界佔絕大多數';
  if (winPct < 45) return '門偏窄，中柱同出界機會高過射入';
  if (winPct <= 55) return '射入同唔入差不多一半半睇運';
  if (winPct < 75) return '門算闊，射入機會佔上風';
  if (winPct < 85) return '門好闊，射入機會相當高';
  return '門非常闊，幾乎成個龍門打開哂，但仍有中柱同出界可能';
}

export function calcDragonGate(input: DragonGateInput): DragonGateResult {
  const a = Math.floor(input.cardA);
  const b = Math.floor(input.cardB);
  const winMult = Number.isFinite(input.winMult) && (input.winMult ?? 0) > 0 ? Number(input.winMult) : 1;
  const postPenalty = Number.isFinite(input.postPenalty) && (input.postPenalty ?? 0) >= 0 ? Number(input.postPenalty) : 2;

  const fail = (msg: string): DragonGateResult => ({
    valid: false,
    error: msg,
    low: 0,
    high: 0,
    lowLabel: '',
    highLabel: '',
    gapRanks: 0,
    remainingTotal: 0,
    winCards: 0,
    postCards: 0,
    missCards: 0,
    winPct: 0,
    postPct: 0,
    missPct: 0,
    winPctText: '—',
    postPctText: '—',
    missPctText: '—',
    comment: msg,
    ev: 0,
    evText: '—',
    keyLine: '—',
    plain: '—',
    math: '—',
    copyText: '',
    shareText: '',
  });

  if (!ALL_RANKS.includes(a as (typeof ALL_RANKS)[number]) || !ALL_RANKS.includes(b as (typeof ALL_RANKS)[number])) {
    return fail('請揀選 A 至 K 之間嘅兩張門牌');
  }

  if (a === b) {
    return fail('門柱一樣，無得射');
  }

  const low = Math.min(a, b);
  const high = Math.max(a, b);
  const lowLabel = RANK_LABELS[low];
  const highLabel = RANK_LABELS[high];
  const gapRanks = high - low - 1;

  const seen = input.seenByRank ?? {};
  let winCards = 0;
  let postCards = 0;
  let missCards = 0;

  for (const r of ALL_RANKS) {
    const usedByPosts = (r === low ? 1 : 0) + (r === high ? 1 : 0);
    const maxExtra = Math.max(0, 4 - usedByPosts);
    const rawSeen = Number(seen[r] ?? 0);
    if (!Number.isFinite(rawSeen) || rawSeen < 0 || !Number.isInteger(rawSeen)) {
      return fail(`點數 ${RANK_LABELS[r]} 已出牌數必須係 0 至 ${maxExtra} 嘅整數`);
    }
    if (rawSeen > maxExtra) {
      return fail(`點數 ${RANK_LABELS[r]} 最多剩 ${maxExtra} 張可扣減(一副牌每點得4張)`);
    }
    const rem = 4 - usedByPosts - rawSeen;
    if (r > low && r < high) winCards += rem;
    else if (r === low || r === high) postCards += rem;
    else missCards += rem;
  }

  const remainingTotal = winCards + postCards + missCards;
  if (remainingTotal <= 0) {
    return fail('牌堆已經無剩低牌，請減少已出牌數量');
  }

  const [winPct, postPct, missPct] = splitPercentagesExact100(winCards, postCards, missCards);
  const winPctText = formatPctClean(winPct);
  const postPctText = formatPctClean(postPct);
  const missPctText = formatPctClean(missPct);
  const comment = getDragonGateComment(gapRanks, winPct);

  const ev = (winCards * winMult - postCards * postPenalty - missCards * 1) / remainingTotal;
  const evSign = ev > 0 ? '+' : '';
  const evText = `${evSign}${ev.toFixed(3)}倍`;

  const extraDealt = 50 - remainingTotal;
  const keyLine = `${lowLabel}同${highLabel}｜剩${remainingTotal}隻牌｜射入${winPctText}(${winCards}隻)・中柱${postPctText}(${postCards}隻)・出界${missPctText}(${missCards}隻)。`;
  const plain =
    `兩張門牌係 ${lowLabel} 同 ${highLabel}，中間有 ${gapRanks} 個點數可以射入。\n` +
    `一副 52 張牌扣走兩張門牌${extraDealt > 0 ? `同已出嘅 ${extraDealt} 張牌` : ''}，仲剩 ${remainingTotal} 隻牌未出。\n` +
    `當中可以射入嘅有 ${winCards} 隻(${winPctText})、中柱(同門牌一樣，各門柱唔計射入)有 ${postCards} 隻(${postPctText})、出界有 ${missCards} 隻(${missPctText})。\n` +
    `三個百分比加埋啱啱好 100%。純屬計機會，唔係落注建議。`;

  const math =
    `已知條件：門牌=${lowLabel}(${low})、${highLabel}(${high})；剩餘牌數=${remainingTotal}隻${extraDealt > 0 ? `(已額外出${extraDealt}隻)` : ''}\n` +
    `公式：門闊=${high}−${low}−1；P(射入)=射入隻數÷剩餘隻數；P(中柱)=中柱隻數÷剩餘隻數；P(出界)=出界隻數÷剩餘隻數\n` +
    `代入：門闊=${high}−${low}−1=${gapRanks}；射入=${winCards}隻、中柱=${postCards}隻、出界=${missCards}隻\n` +
    `運算：射入=${winCards}÷${remainingTotal}≈${winPctText}；中柱=${postCards}÷${remainingTotal}≈${postPctText}；出界=${missCards}÷${remainingTotal}≈${missPctText}\n` +
    `答案：射入${winPctText}、中柱${postPctText}、出界${missPctText}(合計100%)`;

  const copyText =
    `【${TOOL_TITLE}】\n` +
    `門牌：${lowLabel}同${highLabel}(門入面有${gapRanks}個點｜剩${remainingTotal}隻牌)\n` +
    `射入：${winPctText}(${winCards}隻)\n` +
    `中柱：${postPctText}(${postCards}隻)\n` +
    `出界：${missPctText}(${missCards}隻)\n` +
    `${comment}`;

  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `門牌${lowLabel}同${highLabel}(門入面有${gapRanks}個點｜剩${remainingTotal}隻)｜射入${winPctText}(${winCards}隻)・中柱${postPctText}(${postCards}隻)・出界${missPctText}(${missCards}隻)(純屬計機會)`,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    low,
    high,
    lowLabel,
    highLabel,
    gapRanks,
    remainingTotal,
    winCards,
    postCards,
    missCards,
    winPct,
    postPct,
    missPct,
    winPctText,
    postPctText,
    missPctText,
    comment,
    ev,
    evText,
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}
