/**
 * 麻雀計番點計(香港牌例娛樂參考，各枱有別，以開枱講明為準)
 * 純前端運算，唔鼓勵賭博、唔連任何賭博網站。
 */
import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type StakeMode = 'half' | 'full' | 'custom';
export type WinMode = 'zimo' | 'discard-half' | 'discard-full';

export interface FaanDef {
  id: string;
  label: string;
  faan: number;
  group: 'basic' | 'win' | 'pattern' | 'limit';
  isLimit?: boolean;
  note?: string;
}

export const FAAN_DEFS: readonly FaanDef[] = [
  // 基本番 / 牌型
  { id: 'chicken', label: '雞糊', faan: 0, group: 'basic', note: '無其他牌型番' },
  { id: 'menqing', label: '門清', faan: 1, group: 'basic', note: '無上無碰無明槓' },
  { id: 'zimo', label: '自摸', faan: 1, group: 'win', note: '自己摸牌食糊' },
  { id: 'noflower', label: '無花', faan: 1, group: 'basic', note: '全手牌無花牌' },
  { id: 'kongbloom', label: '槓上開花', faan: 1, group: 'win', note: '槓牌後補牌食糊' },
  { id: 'robkong', label: '搶槓', faan: 1, group: 'win', note: '搶人哋加槓食糊' },
  { id: 'lastdraw', label: '海底撈月', faan: 1, group: 'win', note: '最後一隻牌自摸' },
  { id: 'lastdiscard', label: '河底撈魚', faan: 1, group: 'win', note: '最後一隻牌出沖食糊' },
  { id: 'halfself', label: '半求人', faan: 1, group: 'win', note: '全副落地單吊自摸' },

  // 大牌型
  { id: 'mixedflush', label: '混一色', faan: 3, group: 'pattern', note: '一門花色加番子' },
  { id: 'alltriplets', label: '對對糊', faan: 3, group: 'pattern', note: '四組刻子加一對眼' },
  { id: 'smalldragons', label: '小三元', faan: 5, group: 'pattern', note: '兩組箭刻加一對箭眼' },
  { id: 'pureflush', label: '清一色', faan: 7, group: 'pattern', note: '全副同一門花色' },
  { id: 'bigdragons', label: '大三元', faan: 8, group: 'pattern', note: '齊中發白三組刻子' },
  { id: 'allhonors', label: '字一色', faan: 10, group: 'pattern', note: '全副番子' },
  { id: 'allterminals', label: '清么九', faan: 10, group: 'pattern', note: '全副只有一或九' },
  { id: 'smallwinds', label: '小四喜', faan: 10, group: 'pattern', note: '三組風刻加一對風眼' },

  // 例牌(13番，唔再加其他番)
  { id: 'thirteenorphans', label: '十三么', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'bigwinds', label: '大四喜', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'heavenly', label: '天糊', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'earthly', label: '地糊', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
];

export const LIMIT_FAAN_IDS = new Set(['thirteenorphans', 'bigwinds', 'heavenly', 'earthly']);

export interface MahjongInput {
  selectedIds: string[];
  fanziCount: number; // 番子刻子(0–4，每組1番)
  flowerCount: number; // 正花隻數(0–4，每隻1番)
  stakeMode: StakeMode;
  customBase3: number; // 自訂3番金額($)
  capFaan: number; // 封頂番數(預設10，0代表唔封頂)
  winMode: WinMode;
}

export interface MahjongPayoutLine {
  label: string;
  multiplier: number;
  amount: number;
}

export interface MahjongCalcResult {
  valid: boolean;
  error?: string;
  rawFaan: number;
  effectiveFaan: number;
  isCapped: boolean;
  isLimitHand: boolean;
  limitNames: string[];
  items: Array<{ label: string; faan: number }>;
  warnings: string[];
  base3Amount: number;
  perShare: number;
  payouts: MahjongPayoutLine[];
  winnerTotal: number;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareText: string;
}

export function getStakeBase3(mode: StakeMode, customBase3: number): number {
  if (mode === 'half') return 16;
  if (mode === 'full') return 32;
  return customBase3;
}

export function formatMahjongMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const rounded = Math.round(amount * 100) / 100;
  return formatHkdAmount(rounded);
}

export function calcMahjongFaan(input: MahjongInput): MahjongCalcResult {
  const emptyFail = (msg: string): MahjongCalcResult => ({
    valid: false,
    error: msg,
    rawFaan: 0,
    effectiveFaan: 0,
    isCapped: false,
    isLimitHand: false,
    limitNames: [],
    items: [],
    warnings: [],
    base3Amount: 0,
    perShare: 0,
    payouts: [],
    winnerTotal: 0,
    keyLine: '—',
    plain: '—',
    math: '—',
    copyText: '',
    shareText: '',
  });

  const base3Amount = getStakeBase3(input.stakeMode, input.customBase3);
  if (!Number.isFinite(base3Amount) || base3Amount <= 0) {
    return emptyFail('請輸入大於0嘅3番底注金額');
  }

  const capFaan = input.capFaan;
  if (!Number.isFinite(capFaan) || !Number.isInteger(capFaan) || capFaan < 0) {
    return emptyFail('封頂番數必須係0或正整數(0代表唔封頂)');
  }

  const fanziCount = Math.max(0, Math.min(4, Math.floor(Number(input.fanziCount) || 0)));
  const flowerCount = Math.max(0, Math.min(4, Math.floor(Number(input.flowerCount) || 0)));
  const selectedSet = new Set(input.selectedIds.filter((id) => id !== 'zimo'));
  const warnings: string[] = [];

  // 1. Check 例牌(13番) first
  const limitSelected = FAAN_DEFS.filter((d) => d.isLimit && selectedSet.has(d.id));
  const isLimitHand = limitSelected.length > 0;
  const limitNames = limitSelected.map((d) => d.label);

  const nonLimitIds = Array.from(selectedSet).filter((id) => !LIMIT_FAAN_IDS.has(id));
  const hasOtherFaan = nonLimitIds.length > 0 || fanziCount > 0 || flowerCount > 0;
  const isPureChicken = selectedSet.has('chicken') && !isLimitHand && nonLimitIds.length === 1 && fanziCount === 0 && flowerCount === 0;
  const autoZimo = input.winMode === 'zimo' && !isLimitHand && !isPureChicken;

  // 2. Check 雞糊 conflicts
  if (selectedSet.has('chicken')) {
    const otherPatterns = nonLimitIds.filter((id) => id !== 'chicken');
    if (isLimitHand || otherPatterns.length > 0 || fanziCount > 0 || flowerCount > 0) {
      warnings.push('雞糊(0番)唔可以同時剔其他牌型番；如只有雞糊，請取消其他選項。');
    }
  }

  // 3. Check logical contradictions
  if (selectedSet.has('noflower') && flowerCount > 0) {
    warnings.push('「無花」同「正花」唔可以同時出現，請只保留其中一樣。');
  }
  if (selectedSet.has('pureflush') && selectedSet.has('mixedflush')) {
    warnings.push('「清一色」同「混一色」唔可以同時出現。');
  }
  if (selectedSet.has('pureflush') && selectedSet.has('allhonors')) {
    warnings.push('「清一色」同「字一色」唔可以同時出現。');
  }
  if (selectedSet.has('bigdragons') && selectedSet.has('smalldragons')) {
    warnings.push('「大三元」同「小三元」唔可以同時出現。');
  }
  if (selectedSet.has('bigwinds') && selectedSet.has('smallwinds')) {
    warnings.push('「大四喜」同「小四喜」唔可以同時出現。');
  }
  if (selectedSet.has('lastdraw') && selectedSet.has('lastdiscard')) {
    warnings.push('「海底撈月(自摸)」同「河底撈魚(出沖)」唔可以同時出現。');
  }
  if (selectedSet.has('halfself') && input.winMode !== 'zimo') {
    warnings.push('「半求人」屬自摸牌型，計錢方式建議切換為「自摸」。');
  }

  // 4. Build effective items list
  const items: Array<{ label: string; faan: number }> = [];
  let rawFaan = 0;

  if (isLimitHand) {
    if (hasOtherFaan) {
      warnings.push(`已揀例牌「${limitNames.join('/')}」(13番)，例牌唔再疊加其他番，已只按13番計。`);
    }
    if (limitSelected.length > 1) {
      warnings.push(`同時揀咗多個例牌(${limitNames.join('/')})，已按單一例牌13番計，實際以開枱講明為準。`);
    }
    items.push({ label: `${limitNames[0]}(例牌)`, faan: 13 });
    rawFaan = 13;
  } else {
    for (const def of FAAN_DEFS) {
      if (def.isLimit || def.id === 'zimo') continue;
      if (!selectedSet.has(def.id)) continue;
      if (def.id === 'chicken' && (nonLimitIds.length > 1 || fanziCount > 0 || flowerCount > 0)) {
        continue; // Do not list chicken alongside real faan
      }
      items.push({ label: def.label, faan: def.faan });
      rawFaan += def.faan;
    }
    if (autoZimo) {
      items.push({ label: '自摸', faan: 1 });
      rawFaan += 1;
    }
    if (fanziCount > 0) {
      items.push({ label: `番子(${fanziCount}組)`, faan: fanziCount });
      rawFaan += fanziCount;
    }
    if (flowerCount > 0) {
      items.push({ label: `正花(${flowerCount}隻)`, faan: flowerCount });
      rawFaan += flowerCount;
    }
    if (items.length === 0) {
      items.push({ label: '雞糊', faan: 0 });
    }
  }

  // 5. Apply cap (0 means no cap)
  const isCapped = capFaan > 0 && rawFaan > capFaan;
  const effectiveFaan = isCapped ? capFaan : rawFaan;

  // 6. Doubling formula from 3-faan base (works both above & below 3 faan!)
  const perShare = Math.round(base3Amount * Math.pow(2, effectiveFaan - 3) * 100) / 100;

  // 7. Payout breakdown by win mode
  let payouts: MahjongPayoutLine[];
  let winnerTotal: number;
  if (input.winMode === 'zimo') {
    payouts = [
      { label: '其餘3家(每家)', multiplier: 1, amount: perShare },
    ];
    winnerTotal = Math.round(perShare * 3 * 100) / 100;
  } else if (input.winMode === 'discard-half') {
    payouts = [
      { label: '出沖者(雙份)', multiplier: 2, amount: Math.round(perShare * 2 * 100) / 100 },
      { label: '其餘2家(每家)', multiplier: 1, amount: perShare },
    ];
    winnerTotal = Math.round(perShare * 4 * 100) / 100;
  } else {
    payouts = [
      { label: '出沖者(包3份)', multiplier: 3, amount: Math.round(perShare * 3 * 100) / 100 },
      { label: '其餘2家(每家)', multiplier: 0, amount: 0 },
    ];
    winnerTotal = Math.round(perShare * 3 * 100) / 100;
  }

  const stakeShort = input.stakeMode === 'half' ? '半辣3番$16' : input.stakeMode === 'full' ? '一辣3番$32' : `自訂3番${formatMahjongMoney(base3Amount)}`;
  const winShort = input.winMode === 'zimo' ? '自摸三家各一份' : input.winMode === 'discard-half' ? '出沖半銃' : '出沖全銃';
  const capLabel = capFaan === 0 ? '唔封頂' : `${capFaan}番封頂`;
  const autoZimoNote = isLimitHand
    ? '例牌13番唔另加自摸番'
    : isPureChicken
      ? '雞糊唔另加自摸番'
      : input.winMode === 'zimo'
        ? '揀自摸自動加1番'
        : '出沖唔加自摸番';

  const faanLine = isLimitHand
    ? `${limitNames[0]}=13番`
    : items.length >= 2
      ? `${items.map((it) => String(it.faan)).join('+')}=${rawFaan}番`
      : `${rawFaan}番`;

  const expDiff = effectiveFaan - 3;
  const powExpr = `2^(${effectiveFaan}−3)=2^${expDiff}=${Math.pow(2, expDiff)}`;

  const payerDetailLines = input.winMode === 'zimo'
    ? `  • 家1=${formatMahjongMoney(perShare)}、家2=${formatMahjongMoney(perShare)}、家3=${formatMahjongMoney(perShare)}\n  • 食糊者合共收=${formatMahjongMoney(perShare)}+${formatMahjongMoney(perShare)}+${formatMahjongMoney(perShare)}=${formatMahjongMoney(winnerTotal)}`
    : input.winMode === 'discard-half'
      ? `  • 出沖者=2×${formatMahjongMoney(perShare)}=${formatMahjongMoney(perShare * 2)}\n  • 其餘2家各1×${formatMahjongMoney(perShare)}=${formatMahjongMoney(perShare)}\n  • 食糊者合共收=${formatMahjongMoney(perShare * 2)}+${formatMahjongMoney(perShare)}+${formatMahjongMoney(perShare)}=${formatMahjongMoney(winnerTotal)}`
      : `  • 出沖者=3×${formatMahjongMoney(perShare)}=${formatMahjongMoney(perShare * 3)}\n  • 其餘2家=$0\n  • 食糊者合共收=${formatMahjongMoney(winnerTotal)}`;

  const payoutSummary = input.winMode === 'zimo'
    ? `三家各畀${formatMahjongMoney(perShare)}，食糊者共收${formatMahjongMoney(winnerTotal)}`
    : input.winMode === 'discard-half'
      ? `出沖者畀${formatMahjongMoney(perShare * 2)}、其餘兩家各畀${formatMahjongMoney(perShare)}，食糊者共收${formatMahjongMoney(winnerTotal)}`
      : `出沖者全銃包${formatMahjongMoney(perShare * 3)}、其餘兩家$0，食糊者共收${formatMahjongMoney(winnerTotal)}`;

  const keyLine = `${effectiveFaan}番，${stakeShort}，${winShort}：每份${formatMahjongMoney(perShare)}，共收${formatMahjongMoney(winnerTotal)}`;

  const plain =
    `自摸附加1番由「食糊方式」自動決定：${autoZimoNote}。\n` +
    `逐項計出共${rawFaan}番` +
    (isCapped ? `，按${capFaan}番封頂計為${effectiveFaan}番` : '') +
    `。\n按${stakeShort}倍增公式，每多1番金額倍增，${effectiveFaan}番每份係${formatMahjongMoney(perShare)}。\n${winShort}：${payoutSummary}。`;

  const math =
    `已知條件：計法=${stakeShort}、封頂=${capLabel}、食糊方式=${winShort}、自摸附加=${autoZimoNote}、計算項目=${items.map((it) => `${it.label}${it.faan}番`).join('、')}\n\n` +
    `公式：每份金額=3番基準×2^(有效番數−3)\n\n` +
    `1. 逐項番數加總：\n` +
    items.map((it) => `  • ${it.label}：${it.faan}番`).join('\n') +
    `\n  • 合計=${faanLine}\n\n` +
    `2. 封頂處理：${isCapped ? `${rawFaan}番超過${capFaan}番上限，按${capFaan}番計` : `${rawFaan}番未超上限，維持${effectiveFaan}番`}\n\n` +
    `3. 每份金額倍增推導：\n  • ${powExpr}\n  • 每份=${formatMahjongMoney(base3Amount)}×${Math.pow(2, expDiff)}=${formatMahjongMoney(perShare)}\n\n` +
    `4. 各家付款代入與核對：\n${payerDetailLines}\n\n` +
    `結果：${effectiveFaan}番｜每份${formatMahjongMoney(perShare)}｜${payoutSummary}`;

  const copyText =
    `【麻雀計番點計】${effectiveFaan}番${isCapped ? `，原${rawFaan}番封頂` : ''}\n` +
    `牌型：${items.map((it) => it.label).join('、')}\n` +
    `計法：${stakeShort}，${winShort}，${capLabel}\n` +
    `每份：${formatMahjongMoney(perShare)}\n` +
    `${payoutSummary}\n` +
    `牌例各枱有別，以開枱講明為準，只供娛樂參考。`;

  const shareText = buildResultShareText({
    icon: '🀄',
    title: '麻雀計番點計',
    resultText: `${effectiveFaan}番，${stakeShort}，${winShort}：每份${formatMahjongMoney(perShare)}，${payoutSummary}，只供娛樂參考。`,
    slug: 'mahjong-faan',
    url: '/tools/mahjong-faan/',
  });

  return {
    valid: true,
    rawFaan,
    effectiveFaan,
    isCapped,
    isLimitHand,
    limitNames,
    items,
    warnings,
    base3Amount,
    perShare,
    payouts,
    winnerTotal,
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}
