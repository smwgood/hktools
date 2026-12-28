/**
 * 「做節圍數餸菜份量」純前端計算核心
 * 以「圍數」(預設一圍 10–12 人) 為單位，計算團年、冬至、家常聚餐餸菜與酒水份量範圍
 * 單位採用香港街市常用：斤(1斤=16兩≈0.6048千克)、兩、隻、條、碟，並附千克(kg)對照
 * 唔內置任何酒樓/餅店/超市價格或牌子；預算只支援用戶自填每圍金額
 */
import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type BanquetMode = 'by-people' | 'by-tables';
export type BanquetScene = 'reunion' | 'dongzhi' | 'casual';
export type DrinkRatio = 'low' | 'mid' | 'high';
export type DishKey =
  | 'chicken'
  | 'fish'
  | 'siuMei'
  | 'seafood'
  | 'meat'
  | 'veggie'
  | 'soup'
  | 'dessert';

export const SCENE_LABELS: Record<BanquetScene, string> = {
  reunion: '團年做節',
  dongzhi: '冬至',
  casual: '家常聚餐',
};

export const SCENE_MULT: Record<BanquetScene, number> = {
  reunion: 1.0,
  dongzhi: 0.95,
  casual: 0.85,
};

export const SCENE_DISH_HINT: Record<BanquetScene, string> = {
  reunion: '常見約八餸一湯＋甜品',
  dongzhi: '常見約六至八餸一湯',
  casual: '常見約五至六餸一湯',
};

export const DRINK_RATIO_LABELS: Record<DrinkRatio, string> = {
  low: '少',
  mid: '中',
  high: '多',
};

export const DRINK_RATIO_PCT: Record<DrinkRatio, number> = {
  low: 0.25,
  mid: 0.45,
  high: 0.65,
};

export const ALL_DISH_KEYS: DishKey[] = [
  'chicken',
  'fish',
  'siuMei',
  'seafood',
  'meat',
  'veggie',
  'soup',
  'dessert',
];

export const DISH_LABELS: Record<DishKey, string> = {
  chicken: '雞',
  fish: '魚',
  siuMei: '燒味',
  seafood: '海鮮',
  meat: '豬牛羊',
  veggie: '蔬菜',
  soup: '湯',
  dessert: '甜品',
};

export const CATTY_TO_KG = 0.60478982;

export interface BanquetInput {
  mode: BanquetMode;
  scene: BanquetScene;
  adults: number;
  children: number;
  seniors: number;
  tables: number;
  selectedDishes: DishKey[];
  drinkRatio: DrinkRatio;
  // Advanced options
  portionMult?: number; // default 1.0
  childWeight?: number; // default 0.5 (半份)
  seniorWeight?: number; // default 0.8 (八成)
  maxPerTable?: number; // default 12 (一圍 10–12 人)
  budgetPerTable?: number; // optional user-entered HKD
}

export interface ShoppingItem {
  key: string;
  label: string;
  amountText: string;
  kgRef?: string;
  perTableNote?: string;
  prepTip?: string;
}

export interface BanquetResult {
  valid: boolean;
  error?: string;
  mode: BanquetMode;
  scene: BanquetScene;
  sceneLabel: string;
  recommendedTables: number;
  totalHeadcount: number;
  effectivePeople: number;
  peoplePerTableText: string;
  dishCountHint: string;
  heroValue: string;
  heroLabel: string;
  subline: string;
  dishItems: ShoppingItem[];
  drinkItems: ShoppingItem[];
  budgetSummary?: {
    totalBudget: number;
    perPerson: number;
    text: string;
  };
  keyLine: string;
  plain: string;
  copyText: string;
  shareText: string;
}

const SLUG = 'festival-banquet';
const TOOL_TITLE = '做節圍數餸菜份量';

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

function fmtRange(low: number, high: number, unit: string): string {
  const a = Math.max(0, r1(low));
  const b = Math.max(a, r1(high));
  if (Math.abs(a - b) < 0.05) return `${a}${unit}`;
  return `${a}–${b}${unit}`;
}

function fmtIntRange(low: number, high: number, unit: string): string {
  const a = Math.max(1, Math.floor(low));
  const b = Math.max(a, Math.ceil(high));
  return a === b ? `${a}${unit}` : `${a}–${b}${unit}`;
}

function fmtCattyTael(catty: number): string {
  const totalTael = Math.max(0, Math.round(catty * 16));
  const c = Math.floor(totalTael / 16);
  const t = totalTael % 16;
  if (c === 0) return `${t}兩`;
  if (t === 0) return `${c}斤`;
  return `${c}斤${t}兩`;
}

function fmtKgRange(lowCatty: number, highCatty: number): string {
  return `約${fmtRange(lowCatty * CATTY_TO_KG, highCatty * CATTY_TO_KG, '千克')}`;
}

function checkValidCount(val: number): boolean {
  return Number.isFinite(val) && val >= 0 && Number.isInteger(val);
}

export function calcFestivalBanquet(input: BanquetInput): BanquetResult {
  const sceneLabel = SCENE_LABELS[input.scene];
  const portionMult = Number.isFinite(input.portionMult) && (input.portionMult ?? 0) > 0
    ? Number(input.portionMult)
    : 1;
  const childWeight = Number.isFinite(input.childWeight) && (input.childWeight ?? -1) >= 0
    ? Number(input.childWeight)
    : 0.5;
  const seniorWeight = Number.isFinite(input.seniorWeight) && (input.seniorWeight ?? -1) >= 0
    ? Number(input.seniorWeight)
    : 0.8;
  const maxPerTable = Number.isFinite(input.maxPerTable) && (input.maxPerTable ?? 0) >= 4
    ? Math.floor(Number(input.maxPerTable))
    : 12;

  const baseError = (msg: string): BanquetResult => ({
    valid: false,
    error: msg,
    mode: input.mode,
    scene: input.scene,
    sceneLabel,
    recommendedTables: 0,
    totalHeadcount: 0,
    effectivePeople: 0,
    peoplePerTableText: '—',
    dishCountHint: '—',
    heroValue: '—',
    heroLabel: '輸入有誤',
    subline: msg,
    dishItems: [],
    drinkItems: [],
    keyLine: '—',
    plain: '—',
    copyText: '',
    shareText: '',
  });

  let recommendedTables = 0;
  let totalHeadcount = 0;
  let effectivePeople = 0;
  let peoplePerTableText = '';

  if (input.mode === 'by-people') {
    if (!checkValidCount(input.adults) || !checkValidCount(input.children) || !checkValidCount(input.seniors)) {
      return baseError('請輸入有效整數人數(唔可以係負數或空白)');
    }
    totalHeadcount = input.adults + input.children + input.seniors;
    if (totalHeadcount <= 0) {
      return baseError('請輸入至少1位成人、小童或長者');
    }
    effectivePeople = r1(input.adults + input.children * childWeight + input.seniors * seniorWeight);
    recommendedTables = Math.max(1, Math.ceil(totalHeadcount / maxPerTable));
    const minAvg = Math.floor(totalHeadcount / recommendedTables);
    const maxAvg = Math.ceil(totalHeadcount / recommendedTables);
    peoplePerTableText = minAvg === maxAvg ? `每圍約${minAvg}人` : `每圍約${minAvg}–${maxAvg}人`;
  } else {
    if (!Number.isFinite(input.tables) || input.tables <= 0 || !Number.isInteger(input.tables)) {
      return baseError('請輸入大於0嘅整數圍數');
    }
    recommendedTables = input.tables;
    const lowPeople = recommendedTables * Math.max(6, maxPerTable - 2);
    const highPeople = recommendedTables * maxPerTable;
    totalHeadcount = Math.round((lowPeople + highPeople) / 2);
    effectivePeople = totalHeadcount;
    peoplePerTableText = `每圍${Math.max(6, maxPerTable - 2)}–${maxPerTable}人`;
  }

  const mult = SCENE_MULT[input.scene] * portionMult;
  const t = recommendedTables;
  const dishes = new Set<DishKey>(input.selectedDishes);
  const dishItems: ShoppingItem[] = [];

  if (dishes.has('chicken')) {
    const low = Math.max(1, Math.floor(t * 0.9 * mult));
    const high = Math.max(low, Math.ceil(t * 1.15 * mult));
    dishItems.push({
      key: 'chicken',
      label: '雞(整隻)',
      amountText: fmtIntRange(low, high, '隻'),
      perTableNote: `每圍約1隻`,
      prepTip: '一般斬14–18件，頭尾翼留位排碟',
    });
  }

  if (dishes.has('fish')) {
    const lowCatty = t * 1.2 * mult;
    const highCatty = t * 1.6 * mult;
    dishItems.push({
      key: 'fish',
      label: '魚(整條蒸魚)',
      amountText: `${fmtIntRange(t, Math.ceil(t * Math.max(1, mult)), '條')}｜${fmtCattyTael(lowCatty)}–${fmtCattyTael(highCatty)}`,
      kgRef: fmtKgRange(lowCatty, highCatty),
      perTableNote: `每圍約${fmtCattyTael(lowCatty / t)}–${fmtCattyTael(highCatty / t)}`,
      prepTip: '蒸魚上枱前先預留大長碟',
    });
  }

  if (dishes.has('siuMei')) {
    const lowCatty = t * 0.9 * mult;
    const highCatty = t * 1.3 * mult;
    dishItems.push({
      key: 'siuMei',
      label: '燒味(頭盤一味)',
      amountText: `${fmtRange(lowCatty, highCatty, '斤')}`,
      kgRef: fmtKgRange(lowCatty, highCatty),
      perTableNote: `每圍約${fmtRange(lowCatty / t, highCatty / t, '斤')}`,
      prepTip: '只作其中一味份量估算，詳細斬料組合可睇打邊爐/燒味工具',
    });
  }

  if (dishes.has('seafood')) {
    const lowCatty = t * 1.1 * mult;
    const highCatty = t * 1.6 * mult;
    dishItems.push({
      key: 'seafood',
      label: '海鮮(蝦/蟹/帶子等)',
      amountText: `${fmtRange(lowCatty, highCatty, '斤')}`,
      kgRef: fmtKgRange(lowCatty, highCatty),
      perTableNote: `每圍約${fmtRange(lowCatty / t, highCatty / t, '斤')}`,
      prepTip: '蝦可按每人約2–3隻預算',
    });
  }

  if (dishes.has('meat')) {
    const lowCatty = t * 1.2 * mult;
    const highCatty = t * 1.8 * mult;
    dishItems.push({
      key: 'meat',
      label: '豬牛羊(主菜肉類)',
      amountText: `${fmtRange(lowCatty, highCatty, '斤')}`,
      kgRef: fmtKgRange(lowCatty, highCatty),
      perTableNote: `每圍約${fmtRange(lowCatty / t, highCatty / t, '斤')}`,
      prepTip: '分開1–2碟煮(例：炆腩/炒牛肉)方便夾餸',
    });
  }

  if (dishes.has('veggie')) {
    const lowCatty = t * 1.4 * mult;
    const highCatty = t * 2.0 * mult;
    dishItems.push({
      key: 'veggie',
      label: '蔬菜',
      amountText: `${fmtRange(lowCatty, highCatty, '斤')}`,
      kgRef: fmtKgRange(lowCatty, highCatty),
      perTableNote: `每圍約${fmtRange(lowCatty / t, highCatty / t, '斤')}`,
      prepTip: '上湯浸菜或蠔油生菜各1碟最穩陣',
    });
  }

  if (dishes.has('soup')) {
    dishItems.push({
      key: 'soup',
      label: '湯(老火湯/羹)',
      amountText: `${fmtIntRange(t, t, '大煲')}｜約${fmtRange(t * 2.5 * mult, t * 3.2 * mult, '升')}`,
      perTableNote: `每圍約1大煲(10–12碗)`,
      prepTip: '預計每人1–1.5碗',
    });
  }

  if (dishes.has('dessert')) {
    dishItems.push({
      key: 'dessert',
      label: '甜品/糖水',
      amountText: `${fmtRange(t * 1.8 * mult, t * 2.4 * mult, '升')}或${fmtIntRange(Math.max(1, Math.round(totalHeadcount * 0.8)), totalHeadcount, '份')}`,
      perTableNote: `每圍1大盤/糖水1鍋`,
      prepTip: '湯圓可按每人2–3粒預算',
    });
  }

  // Drinks scaled by drinking ratio (never assuming everyone drinks alcohol)
  const ratioPct = DRINK_RATIO_PCT[input.drinkRatio];
  const drinkers = Math.max(0, Math.round(totalHeadcount * ratioPct));
  const nonDrinkers = Math.max(0, totalHeadcount - drinkers);
  const drinkItems: ShoppingItem[] = [
    {
      key: 'redWine',
      label: '紅酒(750ml)',
      amountText: `${Math.max(1, Math.ceil((drinkers * 0.35) / 1.5))}–${Math.max(1, Math.ceil((drinkers * 0.5) / 1.2))}支`,
      perTableNote: `按飲酒人數(${DRINK_RATIO_LABELS[input.drinkRatio]})估算`,
    },
    {
      key: 'whiteWine',
      label: '白酒(750ml)',
      amountText: `${Math.max(0, Math.floor((drinkers * 0.15) / 1.5))}–${Math.max(1, Math.ceil((drinkers * 0.25) / 1.2))}支`,
      perTableNote: '配海鮮/白肉用',
    },
    {
      key: 'beer',
      label: '啤酒(330ml罐)',
      amountText: `${Math.max(0, Math.floor(drinkers * 1.5))}–${Math.max(2, Math.ceil(drinkers * 2.5))}罐`,
      perTableNote: '約飲酒者每人1.5–2.5罐',
    },
    {
      key: 'soda',
      label: '汽水/無酒精飲品(330ml罐)',
      amountText: `${Math.max(2, Math.ceil(nonDrinkers * 1.2 + drinkers * 0.5))}–${Math.max(4, Math.ceil(nonDrinkers * 1.8 + drinkers * 0.8))}罐`,
      perTableNote: '照顧唔飲酒親友同小童',
    },
    {
      key: 'tea',
      label: '茶水/清水',
      amountText: `${Math.max(1, t)}–${Math.max(2, Math.ceil(t * 1.5))}壺/大支`,
      perTableNote: '每圍最少1壺熱茶',
    },
  ];

  // Optional user-entered budget
  let budgetSummary: BanquetResult['budgetSummary'];
  if (Number.isFinite(input.budgetPerTable) && (input.budgetPerTable ?? 0) > 0) {
    const totalBudget = Number(input.budgetPerTable) * recommendedTables;
    const perPerson = totalHeadcount > 0 ? totalBudget / totalHeadcount : 0;
    budgetSummary = {
      totalBudget,
      perPerson,
      text: `自填每圍${formatHkdAmount(Number(input.budgetPerTable))} → 總預算${formatHkdAmount(totalBudget)}，每人平均約${formatHkdAmount(perPerson)}`,
    };
  }

  const dishCountHint = SCENE_DISH_HINT[input.scene];
  const casualExtraNote =
    input.scene === 'casual' && dishItems.length > 6
      ? `｜已勾選${dishItems.length}類，多過六類屬自己加餸`
      : '';
  const drinkTip = '紅酒白酒啤酒汽水按口味揀一至兩類買，唔使樣樣買到上限';
  const heroValue =
    input.mode === 'by-people'
      ? `建議${recommendedTables}圍`
      : `約${Math.max(6, maxPerTable - 2) * recommendedTables}–${maxPerTable * recommendedTables}人`;
  const heroLabel =
    input.mode === 'by-people'
      ? `${sceneLabel}｜共${totalHeadcount}人(折合${effectivePeople}人份)`
      : `${sceneLabel}｜${recommendedTables}圍參考人數`;
  const subline = `${peoplePerTableText}｜${dishCountHint}(常見約數，非官方標準)${casualExtraNote}`;

  const keyLine = `${sceneLabel}｜${recommendedTables}圍(${peoplePerTableText})，${dishCountHint}，飲酒比例：${DRINK_RATIO_LABELS[input.drinkRatio]}。`;
  const plain =
    `場景：${sceneLabel}(${dishCountHint})。\n` +
    (input.mode === 'by-people'
      ? `總人數${totalHeadcount}人(成人${input.adults}＋小童${input.children}×${childWeight}＋長者${input.seniors}×${seniorWeight}=折合${effectivePeople}人份)，按每圍上限${maxPerTable}人計，建議開${recommendedTables}圍(${peoplePerTableText})。\n`
      : `輸入${recommendedTables}圍，按一圍${Math.max(6, maxPerTable - 2)}–${maxPerTable}人基準，大約夠${Math.max(6, maxPerTable - 2) * recommendedTables}–${maxPerTable * recommendedTables}人食。\n`) +
    `已選${dishItems.length}類餸菜${input.scene === 'casual' && dishItems.length > 6 ? '(多過六類屬自己加餸)' : ''}，按街市常用單位估算份量範圍；酒水按飲酒比例「${DRINK_RATIO_LABELS[input.drinkRatio]}」(約${drinkers}人飲酒)估算。\n` +
    `${drinkTip}。\n` +
    `所有數字只係日常約數，實際會因家人食量同菜式做法而唔同。`;

  const copyLines = [
    `【${TOOL_TITLE}】`,
    `場景：${sceneLabel}｜${heroValue}(${peoplePerTableText})`,
    `碟數參考：${dishCountHint}`,
    '',
    '餸菜採購範圍：',
    ...dishItems.map((i) => `・${i.label}：${i.amountText}${i.kgRef ? `(${i.kgRef})` : ''}`),
    '',
    `酒水估算(飲酒比例：${DRINK_RATIO_LABELS[input.drinkRatio]})：`,
    ...drinkItems.map((i) => `・${i.label}：${i.amountText}`),
    ...(budgetSummary ? ['', budgetSummary.text] : []),
  ];
  const copyText = copyLines.join('\n');

  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `${sceneLabel}｜${heroValue}(${peoplePerTableText})｜已選${dishItems.length}類餸菜`,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    mode: input.mode,
    scene: input.scene,
    sceneLabel,
    recommendedTables,
    totalHeadcount,
    effectivePeople,
    peoplePerTableText,
    dishCountHint,
    heroValue,
    heroLabel,
    subline,
    dishItems,
    drinkItems,
    budgetSummary,
    keyLine,
    plain,
    copyText,
    shareText,
  };
}
