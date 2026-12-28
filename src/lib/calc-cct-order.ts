import { buildResultShareText } from './share';

export type DrinkId =
  | 'milk-tea'
  | 'lemon-tea'
  | 'coffee'
  | 'yuenyeung'
  | 'lemon-water'
  | 'salted-lemon-7'
  | 'horlicks'
  | 'ovaltine'
  | 'cha-zau';

export type TempId = 'hot' | 'iced' | 'room';

export type SweetMilkId =
  | 'normal'
  | 'less-sweet'
  | 'no-sweet'
  | 'less-milk'
  | 'no-milk'
  | 'fei-sa-zau-nai';

export type IceId = 'extra-ice' | 'normal' | 'less-ice' | 'no-ice';

export type FoodId =
  | 'set-breakfast'
  | 'satay-beef-noodle'
  | 'scrambled-egg-toast'
  | 'rice-dish'
  | 'macaroni'
  | 'rice-vermicelli'
  | 'nissin'
  | 'pineapple-bun'
  | 'french-toast';

export type FoodModId =
  | 'extra-base'
  | 'no-scallion'
  | 'less-oil'
  | 'no-spicy'
  | 'egg-scrambled'
  | 'egg-fried'
  | 'noodle-soft'
  | 'noodle-firm'
  | 'toast-toasted'
  | 'toast-untoasted';

export interface DrinkMeta {
  id: DrinkId;
  name: string;
  shortName: string;
  allowedTemps: TempId[];
  allowedSweetMilk: SweetMilkId[];
  baseExplain: string;
}

export const DRINKS: readonly DrinkMeta[] = [
  {
    id: 'milk-tea',
    name: '奶茶',
    shortName: '奶茶',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet', 'less-milk', 'no-milk'],
    baseExplain: '奶茶：港式紅茶配淡奶',
  },
  {
    id: 'lemon-tea',
    name: '檸檬茶',
    shortName: '檸茶',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet'],
    baseExplain: '檸茶：檸檬茶(紅茶加鮮檸檬片)',
  },
  {
    id: 'coffee',
    name: '咖啡',
    shortName: '啡',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet', 'less-milk', 'no-milk', 'fei-sa-zau-nai'],
    baseExplain: '啡：港式咖啡',
  },
  {
    id: 'yuenyeung',
    name: '鴛鴦',
    shortName: '鴛鴦',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet', 'less-milk', 'no-milk', 'fei-sa-zau-nai'],
    baseExplain: '鴛鴦：咖啡加奶茶溝埋',
  },
  {
    id: 'lemon-water',
    name: '檸水',
    shortName: '檸水',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet'],
    baseExplain: '檸水：檸檬水(鮮檸檬片加水)',
  },
  {
    id: 'salted-lemon-7',
    name: '鹹檸七',
    shortName: '鹹檸七',
    allowedTemps: ['iced'],
    allowedSweetMilk: ['normal'],
    baseExplain: '鹹檸七：醃鹹檸檬加七喜汽水',
  },
  {
    id: 'horlicks',
    name: '好立克',
    shortName: '好立克',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet', 'less-milk', 'no-milk'],
    baseExplain: '好立克：麥芽奶飲品',
  },
  {
    id: 'ovaltine',
    name: '阿華田',
    shortName: '阿華田',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal', 'less-sweet', 'no-sweet', 'less-milk', 'no-milk'],
    baseExplain: '阿華田：朱古力麥芽飲品',
  },
  {
    id: 'cha-zau',
    name: '茶走',
    shortName: '茶走',
    allowedTemps: ['hot', 'iced'],
    allowedSweetMilk: ['normal'],
    baseExplain: '茶走：奶茶用煉奶代替淡奶同糖，唔好同普通奶茶混淆',
  },
];

export const TEMP_LABELS: Record<TempId, { label: string; short: string; explain: string }> = {
  hot: { label: '熱', short: '熱', explain: '熱飲' },
  iced: { label: '凍', short: '凍', explain: '凍飲(加冰)' },
  room: { label: '常溫', short: '走冰常溫', explain: '唔加熱、唔加冰' },
};

export const SWEET_MILK_LABELS: Record<SweetMilkId, { label: string; short: string; explain: string }> = {
  normal: { label: '正常', short: '', explain: '' },
  'less-sweet': { label: '少甜', short: '少甜', explain: '少甜：落少啲糖' },
  'no-sweet': { label: '走甜', short: '走甜', explain: '走甜：唔加糖' },
  'less-milk': { label: '少奶', short: '少奶', explain: '少奶：落少啲淡奶' },
  'no-milk': { label: '走奶', short: '走奶', explain: '走奶：唔加淡奶' },
  'fei-sa-zau-nai': { label: '飛沙走奶', short: '飛沙走奶', explain: '飛沙走奶：唔加糖、唔加奶' },
};

export const ICE_LABELS: Record<IceId, { label: string; short: string; explain: string }> = {
  'extra-ice': { label: '多冰', short: '多冰', explain: '多冰：落多啲冰塊' },
  normal: { label: '正常', short: '', explain: '' },
  'less-ice': { label: '少冰', short: '少冰', explain: '少冰：落少啲冰塊' },
  'no-ice': { label: '走冰', short: '走冰', explain: '走冰：唔加冰塊' },
};

export interface FoodMeta {
  id: FoodId;
  name: string;
  shortName: string;
  allowedMods: FoodModId[];
}

export const FOODS: readonly FoodMeta[] = [
  {
    id: 'set-breakfast',
    name: '常餐',
    shortName: '常餐',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'egg-scrambled', 'egg-fried', 'noodle-soft', 'noodle-firm', 'toast-toasted', 'toast-untoasted'],
  },
  {
    id: 'satay-beef-noodle',
    name: '沙嗲牛肉麵',
    shortName: '沙牛麵',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'noodle-soft', 'noodle-firm'],
  },
  {
    id: 'scrambled-egg-toast',
    name: '炒蛋多士',
    shortName: '炒蛋多士',
    allowedMods: ['less-oil', 'egg-scrambled', 'egg-fried', 'toast-toasted', 'toast-untoasted'],
  },
  {
    id: 'rice-dish',
    name: '碟頭飯',
    shortName: '碟頭飯',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'egg-scrambled', 'egg-fried'],
  },
  {
    id: 'macaroni',
    name: '通粉',
    shortName: '通粉',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'noodle-soft', 'noodle-firm'],
  },
  {
    id: 'rice-vermicelli',
    name: '米粉',
    shortName: '米粉',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'noodle-soft', 'noodle-firm'],
  },
  {
    id: 'nissin',
    name: '出前一丁',
    shortName: '一丁',
    allowedMods: ['extra-base', 'no-scallion', 'less-oil', 'no-spicy', 'noodle-soft', 'noodle-firm'],
  },
  {
    id: 'pineapple-bun',
    name: '菠蘿油',
    shortName: '菠蘿油',
    allowedMods: [],
  },
  {
    id: 'french-toast',
    name: '西多士',
    shortName: '西多',
    allowedMods: ['less-oil'],
  },
];

export const FOOD_MOD_LABELS: Record<FoodModId, { label: string; short: string; explain: string }> = {
  'extra-base': { label: '加底', short: '加底', explain: '加底：加多啲飯/麵' },
  'no-scallion': { label: '走青', short: '走青', explain: '走青：唔加蔥花' },
  'less-oil': { label: '少油', short: '少油', explain: '少油：煮嗰陣落少啲油' },
  'no-spicy': { label: '唔辣', short: '唔辣', explain: '唔辣：唔加辣汁/辣椒' },
  'egg-scrambled': { label: '蛋要炒', short: '炒蛋', explain: '炒蛋：雞蛋用炒' },
  'egg-fried': { label: '蛋要煎', short: '煎蛋', explain: '煎蛋：雞蛋用煎' },
  'noodle-soft': { label: '麵要腍', short: '麵腍', explain: '麵腍：麵條煮軟啲' },
  'noodle-firm': { label: '麵要爽', short: '麵爽', explain: '麵爽：麵條煮爽口啲' },
  'toast-toasted': { label: '多士烘底', short: '烘底', explain: '烘底：多士烤脆' },
  'toast-untoasted': { label: '多士唔烘底', short: '唔烘底', explain: '唔烘底：用軟身白方包' },
};

export interface DrinkOrderInput {
  drinkId: DrinkId;
  temp: TempId;
  sweetMilk: SweetMilkId;
  ice: IceId;
}

export interface FoodOrderInput {
  foodId: FoodId;
  mods: FoodModId[];
}

export interface BuiltOrderResult {
  drinkId: DrinkId;
  temp: TempId;
  sweetMilk: SweetMilkId;
  ice: IceId;
  showIce: boolean;
  shorthand: string;
  spoken: string;
  explanations: string[];
  foodShorthand?: string;
}

export interface GuestOrderItem {
  id: string;
  guestName: string;
  drink: DrinkOrderInput;
  food?: FoodOrderInput;
  note?: string;
}

export interface QuickPreset {
  id: string;
  label: string;
  drink: DrinkOrderInput;
}

export const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'lt-less-noice',
    label: '凍檸茶少甜走冰',
    drink: { drinkId: 'lemon-tea', temp: 'iced', sweetMilk: 'less-sweet', ice: 'no-ice' },
  },
  {
    id: 'hot-mt-less',
    label: '熱奶茶少甜',
    drink: { drinkId: 'milk-tea', temp: 'hot', sweetMilk: 'less-sweet', ice: 'normal' },
  },
  {
    id: 'coffee-fszn',
    label: '咖啡飛沙走奶',
    drink: { drinkId: 'coffee', temp: 'hot', sweetMilk: 'fei-sa-zau-nai', ice: 'normal' },
  },
  {
    id: 'cha-zau',
    label: '茶走',
    drink: { drinkId: 'cha-zau', temp: 'hot', sweetMilk: 'normal', ice: 'normal' },
  },
  {
    id: 'salted-7',
    label: '鹹檸七',
    drink: { drinkId: 'salted-lemon-7', temp: 'iced', sweetMilk: 'normal', ice: 'normal' },
  },
];

export function getDrinkMeta(id: DrinkId): DrinkMeta {
  return DRINKS.find((d) => d.id === id) ?? DRINKS[0];
}

export function getFoodMeta(id: FoodId): FoodMeta {
  return FOODS.find((f) => f.id === id) ?? FOODS[0];
}

export function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildSingleOrder(
  drink: DrinkOrderInput,
  food?: FoodOrderInput,
  note?: string
): BuiltOrderResult {
  const meta = getDrinkMeta(drink.drinkId);
  const safeTemp: TempId = meta.allowedTemps.includes(drink.temp)
    ? drink.temp
    : meta.allowedTemps[0];
  const safeSweetMilk: SweetMilkId = meta.allowedSweetMilk.includes(drink.sweetMilk)
    ? drink.sweetMilk
    : 'normal';
  const showIce = safeTemp === 'iced';
  const safeIce: IceId = showIce ? drink.ice : 'normal';

  const tempShort =
    meta.id === 'salted-lemon-7' && safeTemp === 'iced'
      ? ''
      : safeTemp === 'room'
        ? '常溫'
        : TEMP_LABELS[safeTemp].short;

  const shortParts: string[] = [`${tempShort}${meta.shortName}`];
  const spokenParts: string[] = [
    safeTemp === 'iced' && meta.id === 'salted-lemon-7'
      ? `一杯${meta.name}`
      : safeTemp === 'room'
        ? `一杯常溫${meta.name}`
        : `一杯${TEMP_LABELS[safeTemp].label}${meta.name}`,
  ];
  const explanations: string[] = [meta.baseExplain];

  if (safeTemp === 'room') {
    explanations.push('常溫：唔加熱、唔加冰');
  }

  if (safeSweetMilk !== 'normal') {
    const sm = SWEET_MILK_LABELS[safeSweetMilk];
    shortParts.push(sm.short);
    spokenParts.push(sm.label);
    if (sm.explain) explanations.push(sm.explain);
  }

  if (showIce && safeIce !== 'normal') {
    const ice = ICE_LABELS[safeIce];
    shortParts.push(ice.short);
    spokenParts.push(ice.label);
    if (ice.explain) explanations.push(ice.explain);
  }

  let foodShorthand: string | undefined;
  if (food) {
    const fMeta = getFoodMeta(food.foodId);
    const validMods = food.mods.filter((m) => fMeta.allowedMods.includes(m));
    const modShorts = validMods.map((m) => FOOD_MOD_LABELS[m].short);
    const modLabels = validMods.map((m) => FOOD_MOD_LABELS[m].label);
    foodShorthand = [fMeta.shortName, ...modShorts].join(' ');
    spokenParts.push([fMeta.name, ...modLabels].join('，'));
    validMods.forEach((m) => {
      explanations.push(FOOD_MOD_LABELS[m].explain);
    });
  }

  const cleanNote = (note ?? '').trim();
  const noteSuffix = cleanNote ? `(備註：${cleanNote})` : '';

  const shorthand = [shortParts.join(' '), foodShorthand].filter(Boolean).join(' / ');
  const spoken = `唔該，${spokenParts.join('，')}。${noteSuffix}`;

  return {
    drinkId: meta.id,
    temp: safeTemp,
    sweetMilk: safeSweetMilk,
    ice: safeIce,
    showIce,
    shorthand,
    spoken,
    explanations,
    foodShorthand,
  };
}

export function buildGroupOrderText(items: GuestOrderItem[]): string {
  if (items.length === 0) return '';
  const lines: string[] = ['茶餐廳落單紙'];
  items.forEach((item, idx) => {
    const name = item.guestName.trim() || `客人${idx + 1}`;
    const built = buildSingleOrder(item.drink, item.food, item.note);
    const notePart = item.note?.trim() ? `(${item.note.trim()})` : '';
    lines.push(`${idx + 1}. ${name}：${built.shorthand}${notePart}`);
  });
  return lines.join('\n');
}

export function buildOrderCopyText(result: BuiltOrderResult, groupItems: GuestOrderItem[] = []): string {
  if (groupItems.length > 0) {
    return buildGroupOrderText(groupItems);
  }
  return result.spoken;
}

export function buildOrderShareText(
  drink: DrinkOrderInput,
  food?: FoodOrderInput
): string {
  // Never include custom user notes in share text or URL!
  const safeBuilt = buildSingleOrder(drink, food);
  return buildResultShareText({
    icon: '🍋',
    title: '茶餐廳落單紙',
    resultText: `${safeBuilt.shorthand}\n${safeBuilt.spoken}`,
    cta: '你去茶餐廳都可以用：',
    slug: 'cha-chaan-teng-order',
    url: '/tools/cha-chaan-teng-order/',
  });
}
