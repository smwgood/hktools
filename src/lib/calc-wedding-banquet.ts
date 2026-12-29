/**
 * 「婚宴圍數酒水點計」純前端計算核心
 * 針對香港酒樓/酒店婚宴：預設12人一圍、主家席、午宴/晚宴、唔飲酒賓客比例、敬酒、回禮餅卡及自填開瓶費/預算
 * 唔寫死任何酒樓、餅店或酒商價錢；所有酒水同回禮數量輸出為整數範圍
 */
import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type WeddingMode = 'by-tables' | 'by-people';
export type WeddingSession = 'dinner' | 'lunch';
export type FavorUnitMode = 'per-guest' | 'per-couple';

export const SESSION_LABELS: Record<WeddingSession, string> = {
  dinner: '晚宴',
  lunch: '午宴',
};

export const SESSION_DRINK_MULT: Record<WeddingSession, number> = {
  dinner: 1.0,
  lunch: 0.72,
};

export interface WeddingBanquetInput {
  mode: WeddingMode;
  session: WeddingSession;
  tables: number; // 總圍數(含主家席)
  headTableCount: number; // 主家席圍數
  guests: number; // 賓客總人數(by-people模式用)
  nonDrinkerPct: number; // 唔飲酒賓客比例(0–100)
  perTable: number; // 每圍人數(預設12，常見10–14)
  // 進階設定
  includeToast?: boolean; // 是否計敬酒額外支數(預設true)
  favorMode?: FavorUnitMode; // 回禮計算方式(每位賓客/每對或每戶，預設每位賓客)
  favorBufferPct?: number; // 回禮備用比例(預設10%)
  // 預算自填(可選，全部唔寫死酒樓價)
  banquetPricePerTable?: number | null; // 每圍酒席預算(HK$)
  corkagePerBottle?: number | null; // 每支開瓶費(HK$，自填)
  corkageFreePerTable?: number; // 酒樓每圍免開瓶費支數(預設0，用家自填)
  wineUnitPrice?: number | null; // 紅白酒平均每支價(HK$)
  beerUnitPrice?: number | null; // 啤酒每罐/支價(HK$)
  sodaUnitPrice?: number | null; // 汽水每罐價(HK$)
  favorUnitPrice?: number | null; // 回禮/餅卡每份價(HK$)
}

export interface RangeInt {
  min: number;
  max: number;
}

export interface DrinkLineItem {
  key: 'red' | 'white' | 'beer' | 'soda' | 'toast';
  label: string;
  unit: string;
  range: RangeInt;
  rangeText: string;
  note: string;
}

export interface WeddingBanquetResult {
  valid: boolean;
  error?: string;
  mode: WeddingMode;
  session: WeddingSession;
  sessionLabel: string;
  totalTables: number;
  headTables: number;
  guestTables: number;
  totalGuests: number;
  perTable: number;
  nonDrinkerPct: number;
  drinkerPct: number;
  drinkerCount: number;
  nonDrinkerCount: number;
  heroLabel: string;
  heroValue: string;
  subline: string;
  drinkItems: DrinkLineItem[];
  wineTotalRange: RangeInt; // 紅+白酒合共(供計開瓶費參考)
  favorRange: RangeInt;
  favorText: string;
  favorNote: string;
  budget?: {
    banquetTotal: number;
    corkageTotalMin: number;
    corkageTotalMax: number;
    corkageChargeBottlesMin: number;
    corkageChargeBottlesMax: number;
    wineCostMin: number;
    wineCostMax: number;
    beerCostMin: number;
    beerCostMax: number;
    sodaCostMin: number;
    sodaCostMax: number;
    favorCostMin: number;
    favorCostMax: number;
    grandMin: number;
    grandMax: number;
    hasAnyPrice: boolean;
  };
  plainSteps: string;
  keyLine: string;
  copyText: string;
  shareText: string;
}

const SLUG = 'wedding-banquet';
const TOOL_TITLE = '婚宴圍數酒水點計';

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

function makeRange(base: number, lowFactor: number, highFactor: number, minFloor = 0): RangeInt {
  const safeBase = Math.max(0, base);
  if (safeBase === 0) return { min: 0, max: 0 };
  const min = Math.max(minFloor, Math.floor(safeBase * lowFactor));
  const max = Math.max(min, Math.ceil(safeBase * highFactor));
  return { min, max };
}

function fmtRange(r: RangeInt, unit: string): string {
  if (r.min === r.max) return `${r.min}${unit}`;
  return `${r.min}–${r.max}${unit}`;
}

export function calcWeddingBanquet(input: WeddingBanquetInput): WeddingBanquetResult {
  const mode: WeddingMode = input.mode === 'by-people' ? 'by-people' : 'by-tables';
  const session: WeddingSession = input.session === 'lunch' ? 'lunch' : 'dinner';
  const sessionLabel = SESSION_LABELS[session];
  const sessionMult = SESSION_DRINK_MULT[session];
  const perTable = clampInt(input.perTable || 12, 8, 16);
  const nonDrinkerPct = Math.min(100, Math.max(0, Math.round(Number.isFinite(input.nonDrinkerPct) ? input.nonDrinkerPct : 50)));
  const drinkerPct = 100 - nonDrinkerPct;
  const includeToast = input.includeToast !== false;
  const favorMode: FavorUnitMode = input.favorMode === 'per-couple' ? 'per-couple' : 'per-guest';
  const favorBufferPct = Math.min(30, Math.max(0, Math.round(Number.isFinite(input.favorBufferPct ?? 10) ? (input.favorBufferPct ?? 10) : 10)));

  let totalTables = 0;
  let totalGuests = 0;

  if (mode === 'by-tables') {
    if (!Number.isFinite(input.tables) || input.tables <= 0) {
      return buildInvalid(mode, session, perTable, nonDrinkerPct, '請輸入有效嘅總圍數(最少1圍)。');
    }
    totalTables = Math.floor(input.tables);
    totalGuests = totalTables * perTable;
  } else {
    if (!Number.isFinite(input.guests) || input.guests <= 0) {
      return buildInvalid(mode, session, perTable, nonDrinkerPct, '請輸入有效嘅賓客總人數(最少1人)。');
    }
    totalGuests = Math.floor(input.guests);
    totalTables = Math.ceil(totalGuests / perTable);
  }

  const headTables = clampInt(input.headTableCount ?? 2, 0, totalTables);
  const guestTables = Math.max(0, totalTables - headTables);

  const drinkerCount = Math.round((totalGuests * drinkerPct) / 100);
  const nonDrinkerCount = Math.max(0, totalGuests - drinkerCount);

  // 香港酒樓經驗估算：
  // 晚宴每位飲酒賓客約消耗紅酒0.28支、白酒0.08支、啤酒0.6罐；午宴乘0.72
  // 汽水/無酒精飲品：唔飲酒賓客約1.5罐 + 飲酒賓客約0.5罐
  const redBase = drinkerCount * 0.28 * sessionMult;
  const whiteBase = drinkerCount * 0.08 * sessionMult;
  const beerBase = drinkerCount * 0.6 * sessionMult;
  const sodaBase = (nonDrinkerCount * 1.5 + drinkerCount * 0.5) * (session === 'lunch' ? 0.9 : 1.0);
  const toastBase = includeToast ? Math.max(2, Math.ceil(totalTables / 6) + (headTables > 0 ? 1 : 0)) : 0;

  const redRange = makeRange(redBase, 0.85, 1.15, drinkerCount > 0 ? 1 : 0);
  const whiteRange = makeRange(whiteBase, 0.8, 1.2, drinkerCount > 0 ? 1 : 0);
  const beerRange = makeRange(beerBase, 0.85, 1.2, drinkerCount > 0 ? 2 : 0);
  const sodaRange = makeRange(sodaBase, 0.85, 1.15, 2);
  const toastRange = includeToast ? { min: toastBase, max: toastBase + 1 } : { min: 0, max: 0 };

  const drinkItems: DrinkLineItem[] = [
    {
      key: 'red',
      label: '紅酒',
      unit: '支',
      range: redRange,
      rangeText: fmtRange(redRange, '支'),
      note: '婚宴主飲，一般建議備多少少避免斷貨',
    },
    {
      key: 'white',
      label: '白酒',
      unit: '支',
      range: whiteRange,
      rangeText: fmtRange(whiteRange, '支'),
      note: '配海鮮頭盤較受歡迎，按賓客口味調整',
    },
    {
      key: 'beer',
      label: '啤酒',
      unit: '罐/支',
      range: beerRange,
      rangeText: fmtRange(beerRange, '罐/支'),
      note: '開席前同兄弟姊妹席通常消耗較快',
    },
    {
      key: 'soda',
      label: '汽水/無酒精',
      unit: '罐',
      range: sodaRange,
      rangeText: fmtRange(sodaRange, '罐'),
      note: `計埋${nonDrinkerCount}位唔飲酒賓客及飲酒賓客解渴`,
    },
  ];

  if (includeToast) {
    drinkItems.push({
      key: 'toast',
      label: '敬酒用酒(氣泡酒/紅酒)',
      unit: '支',
      range: toastRange,
      rangeText: fmtRange(toastRange, '支'),
      note: '含主家席同新人上台敬酒用，可按酒樓安排調整',
    });
  }

  const wineTotalRange: RangeInt = {
    min: redRange.min + whiteRange.min + (includeToast ? toastRange.min : 0),
    max: redRange.max + whiteRange.max + (includeToast ? toastRange.max : 0),
  };

  // 回禮禮物/餅卡估算
  const favorBase = favorMode === 'per-couple' ? Math.ceil(totalGuests / 2) : totalGuests;
  const favorMin = favorBase;
  const favorMax = Math.ceil(favorBase * (1 + favorBufferPct / 100));
  const favorRange: RangeInt = { min: favorMin, max: Math.max(favorMin, favorMax) };
  const favorUnitLabel = favorMode === 'per-couple' ? '份(按每對/每戶計)' : '份(按每位賓客計)';
  const favorText = fmtRange(favorRange, '份');
  const favorNote = `基本${favorBase}${favorUnitLabel}，上限已加${favorBufferPct}%備用以防臨時加位或親友漏拎`;

  // 自填預算計算(完全無硬編碼酒樓價)
  const cleanNum = (v?: number | null) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  const banquetPrice = cleanNum(input.banquetPricePerTable);
  const corkagePrice = cleanNum(input.corkagePerBottle);
  const corkageFreePerTable = clampInt(input.corkageFreePerTable ?? 0, 0, 10);
  const winePrice = cleanNum(input.wineUnitPrice);
  const beerPrice = cleanNum(input.beerUnitPrice);
  const sodaPrice = cleanNum(input.sodaUnitPrice);
  const favorPrice = cleanNum(input.favorUnitPrice);

  const freeBottles = totalTables * corkageFreePerTable;
  const corkageChargeBottlesMin = Math.max(0, wineTotalRange.min - freeBottles);
  const corkageChargeBottlesMax = Math.max(0, wineTotalRange.max - freeBottles);

  const banquetTotal = Math.round(banquetPrice * totalTables);
  const corkageTotalMin = Math.round(corkagePrice * corkageChargeBottlesMin);
  const corkageTotalMax = Math.round(corkagePrice * corkageChargeBottlesMax);
  const wineCostMin = Math.round(winePrice * wineTotalRange.min);
  const wineCostMax = Math.round(winePrice * wineTotalRange.max);
  const beerCostMin = Math.round(beerPrice * beerRange.min);
  const beerCostMax = Math.round(beerPrice * beerRange.max);
  const sodaCostMin = Math.round(sodaPrice * sodaRange.min);
  const sodaCostMax = Math.round(sodaPrice * sodaRange.max);
  const favorCostMin = Math.round(favorPrice * favorRange.min);
  const favorCostMax = Math.round(favorPrice * favorRange.max);

  const hasAnyPrice =
    banquetPrice > 0 ||
    corkagePrice > 0 ||
    winePrice > 0 ||
    beerPrice > 0 ||
    sodaPrice > 0 ||
    favorPrice > 0;

  const grandMin = banquetTotal + corkageTotalMin + wineCostMin + beerCostMin + sodaCostMin + favorCostMin;
  const grandMax = banquetTotal + corkageTotalMax + wineCostMax + beerCostMax + sodaCostMax + favorCostMax;

  const headDesc = headTables > 0 ? `主家席${headTables}圍＋賓客席${guestTables}圍` : `全部${totalTables}圍`;
  const heroLabel = `${sessionLabel}｜${totalGuests}人(${headDesc})`;
  const heroValue = `${totalTables}圍`;
  const subline = `每圍${perTable}人｜飲酒${drinkerPct}%(${drinkerCount}人)｜唔飲酒${nonDrinkerPct}%(${nonDrinkerCount}人)`;

  const wineLabel = includeToast ? '紅白酒連敬酒共' : '紅白酒共';
  const keyLine = `${sessionLabel}${totalTables}圍(${totalGuests}人)，${wineLabel}${fmtRange(wineTotalRange, '支')}、啤酒${fmtRange(beerRange, '罐/支')}、汽水${fmtRange(sodaRange, '罐')}、回禮${favorText}。`;

  const plainStepsLines = [
    `1. 圍數同人數：${mode === 'by-tables' ? `${totalTables}圍 × 每圍${perTable}人 = ${totalGuests}人` : `${totalGuests}人 ÷ 每圍${perTable}人，向上取整 = ${totalTables}圍`}(含主家席${headTables}圍、賓客席${guestTables}圍)。`,
    `2. 飲酒分配：唔飲酒比例${nonDrinkerPct}%→飲酒${drinkerCount}人、唔飲酒${nonDrinkerCount}人。`,
    `3. 紅酒：${drinkerCount}人 × 0.28支 × ${sessionLabel}倍率${sessionMult} = 約${Math.round(redBase * 10) / 10}支→建議${fmtRange(redRange, '支')}。`,
    `4. 白酒：${drinkerCount}人 × 0.08支 × ${sessionLabel}倍率${sessionMult} = 約${Math.round(whiteBase * 10) / 10}支→建議${fmtRange(whiteRange, '支')}。`,
    `5. 啤酒：${drinkerCount}人 × 0.6罐 × ${sessionLabel}倍率${sessionMult} = 約${Math.round(beerBase * 10) / 10}罐→建議${fmtRange(beerRange, '罐/支')}。`,
    `6. 汽水/無酒精：唔飲酒${nonDrinkerCount}人×1.5＋飲酒${drinkerCount}人×0.5${session === 'lunch' ? '再×0.9(午宴)' : ''}→建議${fmtRange(sodaRange, '罐')}。`,
    includeToast
      ? `7. 敬酒用酒：按${totalTables}圍估算額外${fmtRange(toastRange, '支')}。`
      : '7. 敬酒用酒：已關閉額外計算。',
    `8. ${wineLabel}：下限${redRange.min}+${whiteRange.min}${includeToast ? `+${toastRange.min}` : ''}=${wineTotalRange.min}支；上限${redRange.max}+${whiteRange.max}${includeToast ? `+${toastRange.max}` : ''}=${wineTotalRange.max}支。`,
    `9. 回禮/餅卡：${favorNote}→建議${favorText}。`,
  ];

  if (corkagePrice > 0) {
    plainStepsLines.push(
      `9. 開瓶費(按你自填${formatHkdAmount(corkagePrice)}/支，每圍免${corkageFreePerTable}支即共免${freeBottles}支)：須計開瓶費約${fmtRange({ min: corkageChargeBottlesMin, max: corkageChargeBottlesMax }, '支')}→${formatHkdAmount(corkageTotalMin)}–${formatHkdAmount(corkageTotalMax)}。`
    );
  }

  plainStepsLines.push('註：以上係香港酒樓婚宴常見粗略估算範圍，唔寫死任何酒樓收費，實際請按賓客習慣同場地條款調整。');

  const copyLines = [
    `【${TOOL_TITLE}】${sessionLabel}｜${totalTables}圍(${totalGuests}人)`,
    `${headDesc}｜每圍${perTable}人`,
    `飲酒${drinkerPct}%(${drinkerCount}人)/唔飲酒${nonDrinkerPct}%(${nonDrinkerCount}人)`,
    '',
    ...drinkItems.map((it) => `• ${it.label}：${it.rangeText}`),
    `• 回禮/餅卡：${favorText}`,
  ];

  if (hasAnyPrice) {
    copyLines.push('');
    copyLines.push(
      `自填預算總計：${grandMin === grandMax ? formatHkdAmount(grandMin) : `${formatHkdAmount(grandMin)}–${formatHkdAmount(grandMax)}`}(按你輸入單價估算，非酒樓報價)`
    );
    if (corkagePrice > 0) {
      copyLines.push(
        `其中開瓶費：${corkageTotalMin === corkageTotalMax ? formatHkdAmount(corkageTotalMin) : `${formatHkdAmount(corkageTotalMin)}–${formatHkdAmount(corkageTotalMax)}`}(已扣免開瓶費${freeBottles}支)`
      );
    }
  }

  const shareSummary = `${sessionLabel}${totalTables}圍(${totalGuests}人)：紅白酒${fmtRange(wineTotalRange, '支')}、啤酒${fmtRange(beerRange, '罐/支')}、汽水${fmtRange(sodaRange, '罐')}、回禮${favorText}(僅供參考，非酒樓報價)`;

  return {
    valid: true,
    mode,
    session,
    sessionLabel,
    totalTables,
    headTables,
    guestTables,
    totalGuests,
    perTable,
    nonDrinkerPct,
    drinkerPct,
    drinkerCount,
    nonDrinkerCount,
    heroLabel,
    heroValue,
    subline,
    drinkItems,
    wineTotalRange,
    favorRange,
    favorText,
    favorNote,
    budget: hasAnyPrice
      ? {
          banquetTotal,
          corkageTotalMin,
          corkageTotalMax,
          corkageChargeBottlesMin,
          corkageChargeBottlesMax,
          wineCostMin,
          wineCostMax,
          beerCostMin,
          beerCostMax,
          sodaCostMin,
          sodaCostMax,
          favorCostMin,
          favorCostMax,
          grandMin,
          grandMax,
          hasAnyPrice,
        }
      : undefined,
    plainSteps: plainStepsLines.join('\n'),
    keyLine,
    copyText: copyLines.join('\n'),
    shareText: buildResultShareText({
      icon: '🥂',
      title: TOOL_TITLE,
      resultText: shareSummary,
      slug: SLUG,
      url: `/tools/${SLUG}/`,
    }),
  };
}

function buildInvalid(
  mode: WeddingMode,
  session: WeddingSession,
  perTable: number,
  nonDrinkerPct: number,
  error: string
): WeddingBanquetResult {
  return {
    valid: false,
    error,
    mode,
    session,
    sessionLabel: SESSION_LABELS[session],
    totalTables: 0,
    headTables: 0,
    guestTables: 0,
    totalGuests: 0,
    perTable,
    nonDrinkerPct,
    drinkerPct: 100 - nonDrinkerPct,
    drinkerCount: 0,
    nonDrinkerCount: 0,
    heroLabel: '婚宴圍數酒水點計',
    heroValue: '—',
    subline: error,
    drinkItems: [],
    wineTotalRange: { min: 0, max: 0 },
    favorRange: { min: 0, max: 0 },
    favorText: '—',
    favorNote: '',
    plainSteps: error,
    keyLine: error,
    copyText: '',
    shareText: '',
  };
}
