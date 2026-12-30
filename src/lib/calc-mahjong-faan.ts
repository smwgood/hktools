/**
 * 麻雀計番點計(香港牌例娛樂參考，各枱有別，以開枱講明為準)
 * 底注(二五雞/五一/一二蚊/自訂)與升法(半辣上/辣辣上)分開計算，唔鼓勵賭博、唔連任何賭博網站。
 */
import { buildResultShareText } from './share';

export type StakeMode = '25c' | '50c' | '100c' | 'custom';
export type ScaleMode = 'half-spicy' | 'full-spicy';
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
  { id: 'menqing', label: '門前清', faan: 1, group: 'basic', note: '無上無碰無明槓' },
  { id: 'zimo', label: '自摸', faan: 1, group: 'win', note: '自己摸牌食糊' },
  { id: 'noflower', label: '無花', faan: 1, group: 'basic', note: '全手牌無花牌' },
  { id: 'kongbloom', label: '槓上開花', faan: 1, group: 'win', note: '槓牌後補牌食糊' },
  { id: 'robkong', label: '搶槓', faan: 1, group: 'win', note: '搶人哋加槓食糊' },
  { id: 'lastdraw', label: '海底撈月', faan: 1, group: 'win', note: '最後一隻牌自摸' },
  { id: 'lastdiscard', label: '河底撈魚', faan: 1, group: 'win', note: '最後一隻牌出銃食糊' },
  { id: 'halfself', label: '半求人', faan: 1, group: 'win', note: '全副落地單吊自摸' },

  // 大牌型
  { id: 'mixedflush', label: '混一色', faan: 3, group: 'pattern', note: '一門花色加番子' },
  { id: 'alltriplets', label: '對對糊', faan: 3, group: 'pattern', note: '四組刻子加一對眼' },
  { id: 'mixedterminals', label: '花么九', faan: 4, group: 'pattern', note: '成副牌只有一、九同番子' },
  { id: 'smalldragons', label: '小三元', faan: 5, group: 'pattern', note: '兩組箭刻加一對箭眼' },
  { id: 'pureflush', label: '清一色', faan: 7, group: 'pattern', note: '全副同一門花色' },
  { id: 'bigdragons', label: '大三元', faan: 8, group: 'pattern', note: '齊中發白三組刻子' },
  { id: 'allhonors', label: '字一色', faan: 10, group: 'pattern', note: '全副番子' },
  { id: 'allterminals', label: '全么', faan: 10, group: 'pattern', note: '全副只有一或九' },
  { id: 'smallwinds', label: '小四喜', faan: 10, group: 'pattern', note: '三組風刻加一對風眼' },

  // 例牌(13番，唔再加其他番)
  { id: 'thirteenorphans', label: '十三么', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'bigwinds', label: '大四喜', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'heavenly', label: '天糊', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
  { id: 'earthly', label: '地糊', faan: 13, group: 'limit', isLimit: true, note: '例牌，唔再疊加' },
];

export const LIMIT_FAAN_IDS = new Set(['thirteenorphans', 'bigwinds', 'heavenly', 'earthly']);

/** 香港枱面基本點表(0至13番) */
export const HALF_SPICY_POINTS: readonly number[] = [
  1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384,
];

export const FULL_SPICY_POINTS: readonly number[] = [
  1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192,
];

export function getBasePoints(faan: number, scaleMode: ScaleMode): number {
  const idx = Math.max(0, Math.min(13, Math.floor(faan)));
  return scaleMode === 'half-spicy' ? HALF_SPICY_POINTS[idx] : FULL_SPICY_POINTS[idx];
}

export function getStakeChickenAmount(mode: StakeMode, customChicken: number): number {
  if (mode === '25c') return 0.25;
  if (mode === '50c') return 0.5;
  if (mode === '100c') return 1;
  return customChicken;
}

/** 整數唔顯示小數位；有毫顯示到毫；有仙顯示到仙 */
export function formatMahjongMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const rounded = Math.round(amount * 100) / 100;
  const neg = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  if (Math.abs(abs - Math.round(abs)) < 1e-9) {
    return `${neg}$${Math.round(abs).toLocaleString('en-US')}`;
  }
  const fixed2 = abs.toFixed(2);
  const trimmed = fixed2.endsWith('0') ? fixed2.slice(0, -1) : fixed2;
  const [intPart, decPart] = trimmed.split('.');
  return `${neg}$${Number(intPart).toLocaleString('en-US')}.${decPart}`;
}

/** 廣東話口語毫/仙金額(用於點計出嚟？與數學步驟，避免出現$0.25/$0.5/$1.5) */
export function formatMahjongSpokenMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const rounded = Math.round(amount * 100) / 100;
  const cents = Math.round(rounded * 100);
  if (cents === 25) return '2毫半';
  if (cents === 50) return '5毫';
  if (cents === 100) return '一蚊';
  if (cents === 150) return '一蚊五毫';
  if (cents % 100 === 0) return formatMahjongMoney(rounded);
  const dollars = Math.floor(cents / 100);
  const rem = cents % 100;
  if (rem === 50) return `${dollars}蚊5毫`;
  if (rem === 25) return `${dollars}蚊2毫半`;
  if (rem % 10 === 0) return `${dollars}蚊${rem / 10}毫`;
  return `${dollars}蚊${rem}仙`;
}

export interface MahjongRefRow {
  faan: number;
  fullDiscard: number; // 出銃(全銃出銃家全付) = 4 × 一份
  zimoEach: number; // 自摸每家付 = 2 × 一份
  zimoTotal: number; // 自摸共收 = 6 × 一份
  isCapped: boolean;
}

export function buildReferenceTable(
  stakeMode: StakeMode,
  scaleMode: ScaleMode,
  customChicken: number,
  capFaan: number
): MahjongRefRow[] {
  const chicken = getStakeChickenAmount(stakeMode, customChicken);
  if (!Number.isFinite(chicken) || chicken <= 0) return [];
  const rows: MahjongRefRow[] = [];
  for (let f = 0; f <= 10; f++) {
    const capped = capFaan > 0 && f > capFaan;
    const effFaan = capped ? capFaan : f;
    const perShare = Math.round(getBasePoints(effFaan, scaleMode) * chicken * 100) / 100;
    const fullDiscard = Math.round(perShare * 4 * 100) / 100;
    const zimoEach = Math.round(perShare * 2 * 100) / 100;
    const zimoTotal = Math.round(perShare * 6 * 100) / 100;
    rows.push({
      faan: f,
      fullDiscard,
      zimoEach,
      zimoTotal,
      isCapped: capped,
    });
  }
  return rows;
}

export function getMnemonic(stakeMode: StakeMode, scaleMode: ScaleMode): string | null {
  if (scaleMode !== 'half-spicy' || stakeMode === 'custom') return null;
  if (stakeMode === '25c') return '3番8蚊、8番64、10番128';
  if (stakeMode === '50c') return '3番16、8番128、10番256';
  return '3番32、8番256、10番512';
}

export interface MahjongInput {
  selectedIds: string[];
  fanziCount: number; // 番子刻子(0–4，每組1番)
  flowerCount: number; // 正花隻數(0–4，每隻1番)
  stakeMode: StakeMode;
  scaleMode: ScaleMode;
  customChicken: number; // 自訂雞糊一份金額($)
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
  hasBlockingConflict: boolean;
  rawFaan: number;
  effectiveFaan: number;
  basePoints: number;
  chickenAmount: number;
  isCapped: boolean;
  isLimitHand: boolean;
  limitNames: string[];
  items: Array<{ label: string; faan: number }>;
  warnings: string[];
  perShare: number;
  payouts: MahjongPayoutLine[];
  winnerTotal: number;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareText: string;
}

export function calcMahjongFaan(input: MahjongInput): MahjongCalcResult {
  const emptyFail = (msg: string): MahjongCalcResult => ({
    valid: false,
    error: msg,
    hasBlockingConflict: false,
    rawFaan: 0,
    effectiveFaan: 0,
    basePoints: 0,
    chickenAmount: 0,
    isCapped: false,
    isLimitHand: false,
    limitNames: [],
    items: [],
    warnings: [],
    perShare: 0,
    payouts: [],
    winnerTotal: 0,
    keyLine: '—',
    plain: '—',
    math: '—',
    copyText: '',
    shareText: '',
  });

  const chickenAmount = getStakeChickenAmount(input.stakeMode, input.customChicken);
  if (!Number.isFinite(chickenAmount) || chickenAmount <= 0) {
    return emptyFail('請輸入大於0嘅雞糊一份金額');
  }

  const capFaan = input.capFaan;
  if (!Number.isFinite(capFaan) || !Number.isInteger(capFaan) || capFaan < 0) {
    return emptyFail('封頂番數必須係0或正整數(0代表唔封頂)');
  }

  const fanziCount = Math.max(0, Math.min(4, Math.floor(Number(input.fanziCount) || 0)));
  const flowerCount = Math.max(0, Math.min(4, Math.floor(Number(input.flowerCount) || 0)));
  const selectedSet = new Set(input.selectedIds.filter((id) => id !== 'zimo'));
  const warnings: string[] = [];
  let hasBlockingConflict = false;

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
  if (selectedSet.has('mixedterminals')) {
    const conflictLabels: string[] = [];
    if (selectedSet.has('mixedflush')) conflictLabels.push('混一色');
    if (selectedSet.has('pureflush')) conflictLabels.push('清一色');
    if (selectedSet.has('allterminals')) conflictLabels.push('全么');
    if (selectedSet.has('allhonors')) conflictLabels.push('字一色');
    if (conflictLabels.length > 0) {
      hasBlockingConflict = true;
      warnings.push(`「花么九」唔可以同「${conflictLabels.join('、')}」同時剔選，請先取消衝突牌型。`);
    }
  }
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
    warnings.push('「海底撈月(自摸)」同「河底撈魚(出銃)」唔可以同時出現。');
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
        continue;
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

  // 6. Real HK table formula: 一份金額 = 基本點 × 雞糊一份價錢
  const basePoints = getBasePoints(effectiveFaan, input.scaleMode);
  const perShare = Math.round(basePoints * chickenAmount * 100) / 100;

  // 7. Payout breakdown by win mode
  let payouts: MahjongPayoutLine[];
  let winnerTotal: number;
  if (input.winMode === 'zimo') {
    const each = Math.round(perShare * 2 * 100) / 100;
    payouts = [
      { label: '其餘3家(每家2份)', multiplier: 2, amount: each },
    ];
    winnerTotal = Math.round(each * 3 * 100) / 100;
  } else if (input.winMode === 'discard-half') {
    const shooter = Math.round(perShare * 2 * 100) / 100;
    payouts = [
      { label: '出銃嗰家(2份)', multiplier: 2, amount: shooter },
      { label: '其餘2家(每家1份)', multiplier: 1, amount: perShare },
    ];
    winnerTotal = Math.round((shooter + perShare * 2) * 100) / 100;
  } else {
    const shooter = Math.round(perShare * 4 * 100) / 100;
    payouts = [
      { label: '出銃嗰家(全銃4份)', multiplier: 4, amount: shooter },
      { label: '其餘2家(每家)', multiplier: 0, amount: 0 },
    ];
    winnerTotal = shooter;
  }

  const stakeName =
    input.stakeMode === '25c'
      ? '二五雞'
      : input.stakeMode === '50c'
        ? '五一'
        : input.stakeMode === '100c'
          ? '一二蚊'
          : `自訂${formatMahjongSpokenMoney(chickenAmount)}`;
  const scaleName = input.scaleMode === 'half-spicy' ? '半辣上' : '辣辣上';
  const winName =
    input.winMode === 'zimo'
      ? '自摸'
      : input.winMode === 'discard-half'
        ? '半銃(出銃雙倍)'
        : '全銃(出銃全畀)';
  const capLabel = capFaan === 0 ? '唔封頂' : `${capFaan}番封頂`;

  const autoZimoNote = isLimitHand
    ? '例牌13番唔另加自摸番'
    : isPureChicken
      ? '雞糊唔另加自摸番'
      : input.winMode === 'zimo'
        ? '揀自摸自動加1番'
        : '出銃唔加自摸番';

  const faanLine = isLimitHand
    ? `${limitNames[0]}=13番`
    : items.length >= 2
      ? `${items.map((it) => String(it.faan)).join('+')}=${rawFaan}番`
      : `${rawFaan}番`;

  const eachZimo = Math.round(perShare * 2 * 100) / 100;
  const shooterHalf = Math.round(perShare * 2 * 100) / 100;
  const shooterFull = Math.round(perShare * 4 * 100) / 100;
  const chickenSpoken = formatMahjongSpokenMoney(chickenAmount);
  const perShareSpoken = formatMahjongSpokenMoney(perShare);

  const payoutSummary =
    input.winMode === 'zimo'
      ? `每家畀${formatMahjongMoney(eachZimo)}，食糊者共收${formatMahjongMoney(winnerTotal)}`
      : input.winMode === 'discard-half'
        ? `出銃嗰家畀${formatMahjongMoney(shooterHalf)}、其餘兩家各畀${formatMahjongMoney(perShare)}，食糊者共收${formatMahjongMoney(winnerTotal)}`
        : `出銃嗰家畀${formatMahjongMoney(shooterFull)}，食糊者共收${formatMahjongMoney(winnerTotal)}`;

  const keyLine = `${effectiveFaan}番${isCapped ? '已封頂' : ''}，${stakeName}${scaleName}，${winName}，${payoutSummary}`;

  const payerDetailLines =
    input.winMode === 'zimo'
      ? [
          `  • 其餘3家各畀2份=2×${perShareSpoken}=${formatMahjongMoney(eachZimo)}`,
          `  • 食糊者共收=${formatMahjongMoney(eachZimo)}+${formatMahjongMoney(eachZimo)}+${formatMahjongMoney(eachZimo)}=${formatMahjongMoney(winnerTotal)}`,
        ].join('\n')
      : input.winMode === 'discard-half'
        ? [
            `  • 出銃嗰家畀2份=2×${perShareSpoken}=${formatMahjongMoney(shooterHalf)}`,
            `  • 其餘2家各畀1份=${perShareSpoken}`,
            `  • 食糊者共收=${formatMahjongMoney(shooterHalf)}+${perShareSpoken}+${perShareSpoken}=${formatMahjongMoney(winnerTotal)}`,
          ].join('\n')
        : [
            `  • 出銃嗰家畀4份=4×${perShareSpoken}=${formatMahjongMoney(shooterFull)}`,
            `  • 其餘2家=$0`,
            `  • 食糊者共收=${formatMahjongMoney(winnerTotal)}`,
          ].join('\n');

  const plain =
    `自摸附加1番由「食糊方式」自動決定：${autoZimoNote}。\n` +
    `逐項計出總番數係${rawFaan}番` +
    (isCapped ? `，已按${capFaan}番封頂計為${effectiveFaan}番` : '') +
    `。\n查「${scaleName}」基本點表，${effectiveFaan}番係${basePoints}點；底注「${stakeName}」即雞糊一份${chickenSpoken}。\n` +
    `所以一份銀碼=${basePoints}×${chickenSpoken}=${perShareSpoken}。\n` +
    `${winName}：${payoutSummary}。`;

  const math = [
    `已知條件：底注=${stakeName}(雞糊一份${chickenSpoken})、升法=${scaleName}、封頂=${capLabel}、食糊方式=${winName}、自摸附加=${autoZimoNote}`,
    ``,
    `公式：一份銀碼=基本點×雞糊一份價錢`,
    ``,
    `1. 逐項番數加總：`,
    items.map((it) => `  • ${it.label}：${it.faan}番`).join('\n'),
    `  • 合計=${faanLine}`,
    ``,
    `2. 封頂處理：${isCapped ? `${rawFaan}番超過${capFaan}番上限，已封頂按${capFaan}番計` : `${rawFaan}番未超上限，維持${effectiveFaan}番`}`,
    ``,
    `3. 基本點查表(${scaleName})：`,
    `  • ${effectiveFaan}番對應基本點=${basePoints}`,
    ``,
    `4. 代入計一份銀碼：`,
    `  • 一份=${basePoints}×${chickenSpoken}=${perShareSpoken}`,
    ``,
    `5. 逐家付款與核對：`,
    payerDetailLines,
    ``,
    `結果：${keyLine}`,
  ].join('\n');

  const copyText =
    `【麻雀計番點計】${effectiveFaan}番${isCapped ? `，原${rawFaan}番已封頂` : ''}\n` +
    `牌型：${items.map((it) => it.label).join('、')}\n` +
    `計法：${stakeName}，${scaleName}，${winName}，${capLabel}\n` +
    `${payoutSummary}\n` +
    `牌例各枱有別，以開枱講明為準，只供娛樂參考。`;

  const shareText = buildResultShareText({
    icon: '🀄',
    title: '麻雀計番點計',
    resultText: `${keyLine}，只供娛樂參考。`,
    slug: 'mahjong-faan',
    url: '/tools/mahjong-faan/',
  });

  return {
    valid: true,
    hasBlockingConflict,
    rawFaan,
    effectiveFaan,
    basePoints,
    chickenAmount,
    isCapped,
    isLimitHand,
    limitNames,
    items,
    warnings,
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
