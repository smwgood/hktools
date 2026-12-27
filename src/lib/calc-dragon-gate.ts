/**
 * 「射龍門機會點計？」純前端趣味概率計算核心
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
  /** 進階：入球贏倍數(預設1，例子非標準玩法) */
  winMult?: number;
  /** 進階：撞柱罰倍數(預設2，例子非標準玩法) */
  postPenalty?: number;
}

export interface DragonGateResult {
  valid: boolean;
  error?: string;
  low: number;
  high: number;
  lowLabel: string;
  highLabel: string;
  gapRanks: number; // 中間有幾多個點數可入
  remainingTotal: number;
  winCards: number;
  postCards: number;
  missCards: number;
  winPct: number; // 1 decimal
  postPct: number; // 1 decimal
  missPct: number; // 1 decimal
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
const TOOL_TITLE = '射龍門機會點計？';

/** 將三個非負計數轉成 1 位小數百分比，嚴格保證加埋等於 100.0 */
export function splitPercentagesExact100(a: number, b: number, c: number): [number, number, number] {
  const total = a + b + c;
  if (total <= 0) return [0, 0, 0];
  const raws = [
    (a * 1000) / total,
    (b * 1000) / total,
    (c * 1000) / total,
  ];
  const floors = raws.map((x) => Math.floor(x));
  let rem = 1000 - (floors[0] + floors[1] + floors[2]);
  const order = [0, 1, 2].sort((i, j) => (raws[j] - floors[j]) - (raws[i] - floors[i]));
  for (let k = 0; k < rem; k++) {
    floors[order[k % 3]] += 1;
  }
  return [floors[0] / 10, floors[1] / 10, floors[2] / 10];
}

function getFunComment(gapRanks: number, winPct: number): string {
  if (gapRanks === 0) return '完全無縫，兩張相鄰無得入';
  if (gapRanks === 1) return '門窄到得一線，幾乎要靠運氣';
  if (gapRanks <= 3) return '門偏窄，撞柱同門外機會佔多數';
  if (gapRanks <= 6) return '中等闊度，入同唔入差不多一半半睇運';
  if (gapRanks <= 9) return '門算闊，中間選擇幾多';
  if (winPct >= 80) return '門好闊，幾乎成個龍門打開哂';
  return '門非常闊，但仍然有撞柱同門外可能';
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
  const winPctText = `${winPct.toFixed(1)}%`;
  const postPctText = `${postPct.toFixed(1)}%`;
  const missPctText = `${missPct.toFixed(1)}%`;
  const comment = getFunComment(gapRanks, winPct);

  const ev = (winCards * winMult - postCards * postPenalty - missCards * 1) / remainingTotal;
  const evSign = ev > 0 ? '+' : '';
  const evText = `${evSign}${ev.toFixed(3)}倍`;

  const extraDealt = 50 - remainingTotal;
  const keyLine = `${lowLabel}同${highLabel}｜門闊${gapRanks}點｜入${winPctText}・撞柱${postPctText}・門外${missPctText}。`;
  const plain =
    `兩張門牌係 ${lowLabel} 同 ${highLabel}，中間有 ${gapRanks} 個點數可以入。\n` +
    `一副 52 張牌扣走兩張門牌${extraDealt > 0 ? `同已出嘅 ${extraDealt} 張牌` : ''}，仲剩 ${remainingTotal} 張。\n` +
    `當中可以入嘅有 ${winCards} 張(${winPctText})、撞柱(同門牌一樣，各門柱唔計入球)有 ${postCards} 張(${postPctText})、門外有 ${missCards} 張(${missPctText})。\n` +
    `呢組三個百分比加埋啱啱好 100.0%。純屬趣味概率，唔係落注建議。`;

  const math =
    `已知條件：門牌=${lowLabel}(${low})、${highLabel}(${high})；剩餘牌數=${remainingTotal}張${extraDealt > 0 ? `(已額外出${extraDealt}張)` : ''}\n` +
    `公式：門闊=${high}−${low}−1；P(入)=入球張數÷剩餘張數；P(撞柱)=撞柱張數÷剩餘張數；P(門外)=門外張數÷剩餘張數\n` +
    `代入：門闊=${high}−${low}−1=${gapRanks}；入=${winCards}張、撞柱=${postCards}張、門外=${missCards}張\n` +
    `運算：入=${winCards}÷${remainingTotal}≈${winPctText}；撞柱=${postCards}÷${remainingTotal}≈${postPctText}；門外=${missCards}÷${remainingTotal}≈${missPctText}\n` +
    `答案：入${winPctText}、撞柱${postPctText}、門外${missPctText}(合計100.0%)`;

  const copyText =
    `【${TOOL_TITLE}】\n` +
    `門牌：${lowLabel} 同 ${highLabel}(門闊${gapRanks}點)\n` +
    `入：${winPctText}(${winCards}張)\n` +
    `撞柱：${postPctText}(${postCards}張)\n` +
    `門外：${missPctText}(${missCards}張)\n` +
    `剩餘牌數：${remainingTotal}張｜${comment}`;

  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `門牌${lowLabel}同${highLabel}(闊${gapRanks}點)｜入${winPctText}・撞柱${postPctText}・門外${missPctText}(純屬趣味概率)`,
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
