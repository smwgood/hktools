import { buildResultShareText } from './share';

export type FoodCategory = 'basic' | 'hk' | 'snack' | 'drink-dessert';
export type PortionMultiplier = 0.5 | 1 | 1.5 | 2;
export type AdjustPreset =
  | 'none'
  | 'less-sweet'
  | 'more-sweet'
  | 'no-sauce'
  | 'extra-sauce'
  | 'steamed'
  | 'fried';

export const MIN_COMPARE_SLOTS = 2;
export const MAX_COMPARE_SLOTS = 5;

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  serving: string;
  minKcal: number;
  maxKcal: number;
  per100g?: [number, number];
  note?: string;
}

export const FOOD_CATEGORY_LABELS: Record<FoodCategory | 'all', string> = {
  all: '全部',
  basic: '基本食物',
  hk: '香港特色',
  snack: '零食',
  'drink-dessert': '飲品甜品',
};

export const PORTION_OPTIONS: Array<{ value: PortionMultiplier; label: string }> = [
  { value: 0.5, label: '半份' },
  { value: 1, label: '一份' },
  { value: 1.5, label: '一份半' },
  { value: 2, label: '兩份' },
];

export const ADJUST_OPTIONS: Array<{ id: AdjustPreset; label: string; factor: number }> = [
  { id: 'none', label: '無調整(預設)', factor: 1 },
  { id: 'less-sweet', label: '少甜(-10%)', factor: 0.9 },
  { id: 'more-sweet', label: '多甜(+15%)', factor: 1.15 },
  { id: 'no-sauce', label: '走汁(-15%)', factor: 0.85 },
  { id: 'extra-sauce', label: '多汁(+15%)', factor: 1.15 },
  { id: 'steamed', label: '蒸煮較清(-15%)', factor: 0.85 },
  { id: 'fried', label: '煎炸(+25%)', factor: 1.25 },
];

export const DATA_AUDIT_DATE = '2026年12月';

export const OFFICIAL_NUTRITION_SOURCES: ReadonlyArray<{ label: string; url: string }> = [
  {
    label: '香港食物安全中心「營養資料查詢系統」',
    url: 'https://www.cfs.gov.hk/tc_chi/nutrient/index.php',
  },
  {
    label: '衞生防護中心《熱量知多少》常見食物熱量含量表(PDF)',
    url: 'https://www.chp.gov.hk/files/pdf/exn_nutp_058b.pdf',
  },
  {
    label: '食物安全中心風險評估研究報告(營養素專題總覽)',
    url: 'https://www.cfs.gov.hk/tc_chi/programme/programme_rafs/programme_rafs_n_01.html',
  },
  {
    label: '食物安全中心《本港一些非預先包裝食物的糖含量》',
    url: 'https://www.cfs.gov.hk/tc_chi/programme/programme_rafs/programme_rafs_n_01_19.html',
  },
  {
    label: '食物安全中心《餐飲中常見的中式飲品的糖含量》',
    url: 'https://www.cfs.gov.hk/tc_chi/programme/programme_rafs/programme_rafs_n_01_24.html',
  },
];

/** 全部通用名稱，不含任何餐廳、零食或連鎖店牌子名。已移除「車仔麵」及「兩餸飯」。數值為參考公開資料之粗略估算範圍(約至10 kcal)。 */
export const HK_FOODS: readonly FoodItem[] = [
  // 基本食物 (24)
  { id: 'white-rice', name: '白飯', category: 'basic', serving: '一碗(約200克)', minKcal: 250, maxKcal: 280, per100g: [125, 140] },
  { id: 'brown-rice', name: '糙米飯', category: 'basic', serving: '一碗(約200克)', minKcal: 220, maxKcal: 250, per100g: [110, 125] },
  { id: 'rice-vermicelli', name: '米粉', category: 'basic', serving: '熟一碗(約200克)', minKcal: 200, maxKcal: 240, per100g: [100, 120] },
  { id: 'hor-fun', name: '河粉', category: 'basic', serving: '熟一碗(約200克)', minKcal: 240, maxKcal: 300, per100g: [120, 150] },
  { id: 'macaroni', name: '通粉', category: 'basic', serving: '熟一碗(約200克)', minKcal: 220, maxKcal: 260, per100g: [110, 130] },
  { id: 'pasta', name: '意粉', category: 'basic', serving: '熟一碗(約200克)', minKcal: 250, maxKcal: 310, per100g: [125, 155] },
  { id: 'udon', name: '烏冬', category: 'basic', serving: '熟一碗(約200克)', minKcal: 210, maxKcal: 260, per100g: [105, 130] },
  { id: 'instant-noodle', name: '即食麵', category: 'basic', serving: '一包(油炸乾麵淨重)', minKcal: 380, maxKcal: 480, per100g: [430, 500] },
  { id: 'white-bread', name: '麵包', category: 'basic', serving: '兩片方包(約70克)', minKcal: 180, maxKcal: 220, per100g: [250, 300] },
  { id: 'wholemeal-bread', name: '全麥麵包', category: 'basic', serving: '兩片方包(約70克)', minKcal: 160, maxKcal: 200, per100g: [230, 280] },
  { id: 'mantou', name: '饅頭', category: 'basic', serving: '一個(約100克)', minKcal: 210, maxKcal: 250, per100g: [210, 250] },
  { id: 'congee', name: '粥', category: 'basic', serving: '一碗白粥(約250克)', minKcal: 60, maxKcal: 110, per100g: [25, 45] },
  { id: 'oats', name: '燕麥', category: 'basic', serving: '乾燕麥約50克', minKcal: 180, maxKcal: 200, per100g: [360, 400] },
  { id: 'sweet-potato', name: '番薯', category: 'basic', serving: '一條中型(約150克)', minKcal: 120, maxKcal: 160, per100g: [80, 110] },
  { id: 'corn', name: '粟米', category: 'basic', serving: '一條(可食約120克)', minKcal: 100, maxKcal: 140, per100g: [85, 115] },
  { id: 'egg', name: '雞蛋', category: 'basic', serving: '一隻烚蛋(約50克)', minKcal: 70, maxKcal: 85, per100g: [140, 160] },
  { id: 'tofu', name: '豆腐', category: 'basic', serving: '半盒(約150克)', minKcal: 90, maxKcal: 130, per100g: [60, 90] },
  { id: 'chicken-breast', name: '雞胸', category: 'basic', serving: '一份熟去皮(約100克)', minKcal: 150, maxKcal: 180, per100g: [150, 180] },
  { id: 'chicken-wing', name: '雞翼', category: 'basic', serving: '兩隻熟(約80克)', minKcal: 180, maxKcal: 250, per100g: [220, 300] },
  { id: 'pork-chop', name: '豬扒', category: 'basic', serving: '一塊煎熟(約120克)', minKcal: 280, maxKcal: 380, per100g: [230, 320] },
  { id: 'steak', name: '牛扒', category: 'basic', serving: '一塊煎熟(約150克)', minKcal: 300, maxKcal: 420, per100g: [200, 280] },
  { id: 'salmon', name: '三文魚', category: 'basic', serving: '一份熟(約100克)', minKcal: 190, maxKcal: 240, per100g: [190, 240] },
  { id: 'vegetables', name: '蔬菜', category: 'basic', serving: '一碟焯菜(走油約150克)', minKcal: 30, maxKcal: 60, per100g: [20, 40] },
  { id: 'fruit', name: '生果', category: 'basic', serving: '一份(如一隻蘋果約150克)', minKcal: 70, maxKcal: 100, per100g: [45, 70] },

  // 香港特色 (25) — 已刪除車仔麵及兩餸飯
  { id: 'pineapple-bun-butter', name: '菠蘿油', category: 'hk', serving: '一件(含厚牛油)', minKcal: 380, maxKcal: 500 },
  { id: 'french-toast', name: '西多士', category: 'hk', serving: '一份(含牛油糖漿)', minKcal: 480, maxKcal: 620 },
  { id: 'egg-tart', name: '蛋撻', category: 'hk', serving: '一件(牛油皮/酥皮)', minKcal: 200, maxKcal: 260 },
  { id: 'coconut-tart', name: '椰撻', category: 'hk', serving: '一件', minKcal: 280, maxKcal: 360 },
  { id: 'chicken-pie', name: '雞批', category: 'hk', serving: '一件', minKcal: 320, maxKcal: 420 },
  { id: 'satay-beef-noodle', name: '沙嗲牛肉麵', category: 'hk', serving: '一碗(即食麵連湯)', minKcal: 500, maxKcal: 720 },
  { id: 'set-breakfast', name: '常餐', category: 'hk', serving: '一份(麵+蛋多士，未計飲品)', minKcal: 750, maxKcal: 980 },
  { id: 'char-siu-rice', name: '叉燒飯', category: 'hk', serving: '一碟(約400至480克，連飯及汁)', minKcal: 750, maxKcal: 960 },
  { id: 'siu-mei-combo-rice', name: '燒味雙拼飯', category: 'hk', serving: '一碟(例：叉燒燒肉/油雞)', minKcal: 720, maxKcal: 920 },
  { id: 'dry-fried-beef-horfun', name: '乾炒牛河', category: 'hk', serving: '一碟', minKcal: 850, maxKcal: 1100 },
  { id: 'singapore-noodle', name: '星洲炒米', category: 'hk', serving: '一碟', minKcal: 700, maxKcal: 920 },
  { id: 'mixian', name: '米線', category: 'hk', serving: '一碗(清湯/麻辣視配料)', minKcal: 480, maxKcal: 720 },
  { id: 'wonton-noodle', name: '雲吞麵', category: 'hk', serving: '一碗細蓉至普通碗', minKcal: 360, maxKcal: 480 },
  { id: 'beef-brisket-noodle', name: '牛腩麵', category: 'hk', serving: '一碗', minKcal: 500, maxKcal: 680 },
  { id: 'siu-mai', name: '燒賣', category: 'hk', serving: '一籠4粒/一串', minKcal: 160, maxKcal: 240 },
  { id: 'har-gow', name: '蝦餃', category: 'hk', serving: '一籠4粒', minKcal: 140, maxKcal: 190 },
  { id: 'cheung-fun', name: '腸粉', category: 'hk', serving: '一條/一碟素腸(連少許豉油麻醬)', minKcal: 200, maxKcal: 320 },
  { id: 'turnip-cake', name: '蘿蔔糕', category: 'hk', serving: '兩件煎', minKcal: 180, maxKcal: 260 },
  { id: 'fish-ball', name: '魚蛋', category: 'hk', serving: '一串5至6粒(咖喱/清湯)', minKcal: 110, maxKcal: 180 },
  { id: 'beef-offal', name: '牛雜', category: 'hk', serving: '一小碗(約150克)', minKcal: 220, maxKcal: 340 },
  { id: 'imitation-shark-fin', name: '碗仔翅', category: 'hk', serving: '一小碗(約300克)', minKcal: 100, maxKcal: 170 },
  { id: 'egg-waffle', name: '雞蛋仔', category: 'hk', serving: '一底(原味)', minKcal: 360, maxKcal: 460 },
  { id: 'grid-cake', name: '格仔餅', category: 'hk', serving: '一份(塗牛油花生醬煉奶)', minKcal: 480, maxKcal: 640 },
  { id: 'tofu-pudding', name: '豆腐花', category: 'hk', serving: '一碗(加糖水/黃糖)', minKcal: 140, maxKcal: 220 },
  { id: 'tangyuan', name: '湯圓', category: 'hk', serving: '一碗4粒(芝麻/花生餡連糖水)', minKcal: 280, maxKcal: 380 },

  // 飲品甜品 (7)
  { id: 'red-bean-ice', name: '紅豆冰', category: 'drink-dessert', serving: '一杯', minKcal: 220, maxKcal: 320 },
  { id: 'bubble-tea', name: '珍珠奶茶', category: 'drink-dessert', serving: '一杯正常甜(約500至550ml)', minKcal: 380, maxKcal: 560 },
  { id: 'hk-milk-tea', name: '港式奶茶', category: 'drink-dessert', serving: '一杯(正常甜，約240至300ml)', minKcal: 110, maxKcal: 210 },
  { id: 'lemon-tea', name: '檸檬茶', category: 'drink-dessert', serving: '一杯凍(正常甜)', minKcal: 110, maxKcal: 170 },
  { id: 'salted-lemon-7', name: '鹹檸七', category: 'drink-dessert', serving: '一杯', minKcal: 90, maxKcal: 160 },
  { id: 'mango-sago', name: '楊枝甘露', category: 'drink-dessert', serving: '一碗(約300至350克)', minKcal: 190, maxKcal: 280 },
  { id: 'sesame-paste', name: '芝麻糊', category: 'drink-dessert', serving: '一碗', minKcal: 240, maxKcal: 340 },

  // 香港人常食零食 (33 - 全通用名稱，無牌子)
  { id: 'potato-chips', name: '薯片', category: 'snack', serving: '一小包(約30克)', minKcal: 150, maxKcal: 180, per100g: [510, 560] },
  { id: 'prawn-crackers', name: '蝦條', category: 'snack', serving: '一小包(約30克)', minKcal: 140, maxKcal: 170, per100g: [460, 520] },
  { id: 'cheese-rings', name: '芝士圈', category: 'snack', serving: '一小包(約30克)', minKcal: 150, maxKcal: 180, per100g: [490, 550] },
  { id: 'dried-squid', name: '魷魚絲', category: 'snack', serving: '一小包(約30克)', minKcal: 80, maxKcal: 110, per100g: [280, 350] },
  { id: 'fish-sausage', name: '魚肉腸', category: 'snack', serving: '一條(約30克)', minKcal: 50, maxKcal: 80, per100g: [170, 250] },
  { id: 'seaweed-snack', name: '紫菜', category: 'snack', serving: '一小包(約5克)', minKcal: 20, maxKcal: 40, per100g: [350, 580] },
  { id: 'peanuts', name: '花生', category: 'snack', serving: '一小把(約30克)', minKcal: 170, maxKcal: 200, per100g: [560, 620] },
  { id: 'cashews', name: '腰果', category: 'snack', serving: '一小把(約30克)', minKcal: 160, maxKcal: 190, per100g: [550, 600] },
  { id: 'almonds', name: '杏仁', category: 'snack', serving: '一小把(約30克)', minKcal: 170, maxKcal: 190, per100g: [570, 620] },
  { id: 'chocolate', name: '朱古力', category: 'snack', serving: '一小塊/排(約30克)', minKcal: 150, maxKcal: 180, per100g: [520, 580] },
  { id: 'gummy-candy', name: '軟糖', category: 'snack', serving: '一小包(約30克)', minKcal: 90, maxKcal: 110, per100g: [310, 360] },
  { id: 'marshmallow', name: '棉花糖', category: 'snack', serving: '一小把(約30克)', minKcal: 90, maxKcal: 110, per100g: [310, 350] },
  { id: 'biscuits', name: '餅乾', category: 'snack', serving: '一小包(約30克)', minKcal: 130, maxKcal: 160, per100g: [430, 510] },
  { id: 'wafer', name: '威化餅', category: 'snack', serving: '兩至三件(約30克)', minKcal: 150, maxKcal: 180, per100g: [500, 550] },
  { id: 'egg-roll', name: '蛋卷', category: 'snack', serving: '兩條(約30克)', minKcal: 150, maxKcal: 180, per100g: [480, 540] },
  { id: 'gai-zai-beng', name: '雞仔餅', category: 'snack', serving: '一件(約35克)', minKcal: 140, maxKcal: 190, per100g: [400, 500] },
  { id: 'wife-cake', name: '老婆餅', category: 'snack', serving: '一個(約60克)', minKcal: 220, maxKcal: 280, per100g: [360, 440] },
  { id: 'walnut-cookie', name: '合桃酥', category: 'snack', serving: '一塊(約40克)', minKcal: 190, maxKcal: 240, per100g: [480, 540] },
  { id: 'gwong-so-beng', name: '光酥餅', category: 'snack', serving: '一個(約45克)', minKcal: 160, maxKcal: 210, per100g: [360, 430] },
  { id: 'banana-roll', name: '香蕉糕', category: 'snack', serving: '一條(約50克)', minKcal: 140, maxKcal: 180, per100g: [280, 340] },
  { id: 'milk-candy', name: '牛奶糖', category: 'snack', serving: '三粒(約15克)', minKcal: 60, maxKcal: 80, per100g: [400, 460] },
  { id: 'preserved-plum', name: '話梅', category: 'snack', serving: '三至五粒(約15克)', minKcal: 20, maxKcal: 40, per100g: [150, 250] },
  { id: 'tangerine-plum', name: '陳皮梅', category: 'snack', serving: '三粒(約20克)', minKcal: 40, maxKcal: 70, per100g: [200, 320] },
  { id: 'hawthorn-flake', name: '山楂餅', category: 'snack', serving: '一卷(約20克)', minKcal: 60, maxKcal: 80, per100g: [320, 370] },
  { id: 'licorice-lemon', name: '甘草檸檬', category: 'snack', serving: '一小包(約25克)', minKcal: 60, maxKcal: 90, per100g: [240, 330] },
  { id: 'beef-jerky', name: '牛肉乾', category: 'snack', serving: '一小包(約30克)', minKcal: 90, maxKcal: 120, per100g: [300, 380] },
  { id: 'pork-jerky', name: '豬肉乾', category: 'snack', serving: '一片(約40克)', minKcal: 130, maxKcal: 170, per100g: [320, 410] },
  { id: 'pork-floss', name: '肉鬆', category: 'snack', serving: '兩湯匙(約20克)', minKcal: 80, maxKcal: 110, per100g: [400, 500] },
  { id: 'popcorn', name: '爆谷', category: 'snack', serving: '一小包(約30克)', minKcal: 130, maxKcal: 170, per100g: [420, 520] },
  { id: 'ice-cream', name: '雪糕', category: 'snack', serving: '一球/一小杯(約80克)', minKcal: 160, maxKcal: 240, per100g: [200, 290] },
  { id: 'popsicle', name: '雪條', category: 'snack', serving: '一條(約70克)', minKcal: 60, maxKcal: 140, per100g: [80, 190] },
  { id: 'pudding', name: '布甸', category: 'snack', serving: '一小杯(約100克)', minKcal: 120, maxKcal: 170, per100g: [120, 170] },
  { id: 'jelly', name: '啫喱', category: 'snack', serving: '一小杯(約100克)', minKcal: 60, maxKcal: 90, per100g: [60, 90] },
];

export interface ScaledFoodRange {
  slotId?: string;
  name: string;
  serving: string;
  minKcal: number;
  maxKcal: number;
  midKcal: number;
  portion: PortionMultiplier;
  adjust: AdjustPreset;
  isCustom?: boolean;
}

export interface RankedFoodEntry {
  rank: number;
  item: ScaledFoodRange;
  isHighest: boolean;
  isLowest: boolean;
}

export interface MultiCalorieCompareResult {
  ranked: RankedFoodEntry[];
  headline: string;
  subline: string;
  allSimilar: boolean;
  diffMid: number;
  percentDiff: number;
  totalMinKcal: number;
  totalMaxKcal: number;
  totalMidKcal: number;
  totalRangeText: string;
  riceBowlsEquiv: number;
  sugarTspEquiv: number;
  oilTspEquiv: number;
}

export function getPortionLabel(portion: PortionMultiplier): string {
  return PORTION_OPTIONS.find((p) => p.value === portion)?.label ?? '一份';
}

export function roundToNearest10(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val / 10) * 10;
}

export function formatRange(minKcal: number, maxKcal: number): string {
  if (minKcal === maxKcal) return `約 ${minKcal} kcal`;
  return `約 ${minKcal}–${maxKcal} kcal`;
}

export function getFoodById(id: string): FoodItem {
  return HK_FOODS.find((f) => f.id === id) ?? HK_FOODS[0];
}

export function sanitizeSavedFoodItems(
  items: Array<{ id?: string; name?: string; serving?: string; minKcal?: number; maxKcal?: number; isCustom?: boolean }>
): ScaledFoodRange[] {
  const validIds = new Set(HK_FOODS.map((f) => f.id));
  const out: ScaledFoodRange[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    if (raw.isCustom) {
      if (typeof raw.name === 'string' && Number.isFinite(raw.minKcal) && Number.isFinite(raw.maxKcal)) {
        out.push(
          scaleFoodRange({
            name: raw.name.trim() || '自訂食物',
            serving: typeof raw.serving === 'string' && raw.serving.trim() ? raw.serving.trim() : '一份',
            minKcal: Math.max(0, raw.minKcal!),
            maxKcal: Math.max(0, raw.maxKcal!),
            isCustom: true,
          })
        );
      }
      continue;
    }
    if (raw.id && validIds.has(raw.id)) {
      out.push(scaleFoodRange(getFoodById(raw.id), 1));
    }
  }
  return out;
}

export function filterFoods(query: string, category: FoodCategory | 'all'): FoodItem[] {
  const q = query.trim().toLowerCase();
  const matched = HK_FOODS.filter((f) => {
    const matchCat = category === 'all' || f.category === category;
    const matchQuery = !q || f.name.toLowerCase().includes(q) || f.serving.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });
  return [...matched].sort((a, b) => {
    if (b.maxKcal !== a.maxKcal) return b.maxKcal - a.maxKcal;
    if (b.minKcal !== a.minKcal) return b.minKcal - a.minKcal;
    return a.name.localeCompare(b.name, 'zh-Hant-HK');
  });
}

export function filterFoodsWithFallback(
  query: string,
  category: FoodCategory | 'all'
): { items: FoodItem[]; usedFallbackAll: boolean } {
  const primary = filterFoods(query, category);
  if (primary.length > 0 || category === 'all' || !query.trim()) {
    return { items: primary, usedFallbackAll: false };
  }
  const allMatches = filterFoods(query, 'all');
  return { items: allMatches, usedFallbackAll: allMatches.length > 0 };
}

export function scaleFoodRange(
  food: { slotId?: string; name: string; serving: string; minKcal: number; maxKcal: number; isCustom?: boolean },
  portion: PortionMultiplier = 1,
  adjust: AdjustPreset = 'none'
): ScaledFoodRange {
  const adjObj = ADJUST_OPTIONS.find((a) => a.id === adjust) ?? ADJUST_OPTIONS[0];
  const minRaw = food.minKcal * portion * adjObj.factor;
  const maxRaw = food.maxKcal * portion * adjObj.factor;
  const minKcal = roundToNearest10(minRaw);
  const maxKcal = Math.max(minKcal, roundToNearest10(maxRaw));
  const midKcal = Math.round((minKcal + maxKcal) / 2);

  return {
    slotId: food.slotId,
    name: food.name,
    serving: food.serving,
    minKcal,
    maxKcal,
    midKcal,
    portion,
    adjust,
    isCustom: food.isCustom,
  };
}

export function compareManyFoods(items: ScaledFoodRange[]): MultiCalorieCompareResult {
  const sorted = [...items].sort((a, b) => {
    if (b.maxKcal !== a.maxKcal) return b.maxKcal - a.maxKcal;
    return b.midKcal - a.midKcal;
  });

  const highestMax = sorted[0]?.maxKcal ?? 0;
  const lowestMax = sorted[sorted.length - 1]?.maxKcal ?? 0;
  const highestMid = sorted[0]?.midKcal ?? 0;
  const lowestMid = sorted[sorted.length - 1]?.midKcal ?? 0;

  const diffMid = Math.abs(highestMid - lowestMid);
  const allSimilar = sorted.length < 2 || (Math.abs(highestMax - lowestMax) <= 10 && diffMid <= 10);

  let currentRank = 1;
  const ranked: RankedFoodEntry[] = sorted.map((item, idx) => {
    if (idx > 0 && item.maxKcal !== sorted[idx - 1].maxKcal) {
      currentRank = idx + 1;
    }
    return {
      rank: currentRank,
      item,
      isHighest: !allSimilar && item.maxKcal === highestMax,
      isLowest: !allSimilar && item.maxKcal === lowestMax,
    };
  });

  const highItem = sorted[0];
  const lowItem = sorted[sorted.length - 1];
  const highestEntries = ranked.filter((r) => r.isHighest);
  const percentDiff =
    !allSimilar && lowestMid > 0 ? Math.round((diffMid / lowestMid) * 100) : 0;

  let headline = '估算熱量相若';
  let subline = '已選食物嘅大約範圍接近';
  if (!allSimilar && highItem && lowItem) {
    if (highestEntries.length > 1) {
      const names = highestEntries.map((r) => r.item.name).join('、');
      headline = `${names}並列最高`;
    } else {
      headline = `${highItem.name}最高`;
    }
    subline = `比${lowItem.name}高約 ${diffMid} kcal(多約 ${percentDiff}%)`;
  }

  const total = sumMealCombo(items);

  return {
    ranked,
    headline,
    subline,
    allSimilar,
    diffMid,
    percentDiff,
    totalMinKcal: total.minKcal,
    totalMaxKcal: total.maxKcal,
    totalMidKcal: total.midKcal,
    totalRangeText: formatRange(total.minKcal, total.maxKcal),
    riceBowlsEquiv: Math.round((diffMid / 265) * 10) / 10,
    sugarTspEquiv: Math.round(diffMid / 16),
    oilTspEquiv: Math.round((diffMid / 45) * 10) / 10,
  };
}

export function estimateWalkingMinutes(kcalMid: number, weightKg = 60): number {
  const safeW = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 60;
  const safeKcal = Number.isFinite(kcalMid) && kcalMid > 0 ? kcalMid : 0;
  const kcalPerMin = (3.5 * 3.5 * safeW) / 200;
  return kcalPerMin > 0 ? Math.round(safeKcal / kcalPerMin) : 0;
}

export function sumMealCombo(items: ScaledFoodRange[]): {
  minKcal: number;
  maxKcal: number;
  midKcal: number;
} {
  const minKcal = items.reduce((acc, item) => acc + item.minKcal, 0);
  const maxKcal = items.reduce((acc, item) => acc + item.maxKcal, 0);
  return {
    minKcal: roundToNearest10(minKcal),
    maxKcal: roundToNearest10(maxKcal),
    midKcal: Math.round((minKcal + maxKcal) / 2),
  };
}

export function buildMultiCalorieCopyText(res: MultiCalorieCompareResult): string {
  const lines: string[] = ['香港食物卡路里對照'];
  res.ranked.forEach((r) => {
    const tag = r.isHighest ? '(最高)' : '';
    const portionLabel = getPortionLabel(r.item.portion);
    lines.push(`${r.rank}. ${r.item.name}${tag}(${portionLabel}・${r.item.serving})：${formatRange(r.item.minKcal, r.item.maxKcal)}`);
  });
  lines.push(`一餐加埋：${res.totalRangeText}`);
  lines.push(`結論：${res.headline} — ${res.subline}`);
  lines.push('只係粗略估算範圍，實際因份量、油糖醬汁同店舖煮法而異。');
  return lines.join('\n');
}

export function buildMultiCalorieShareText(res: MultiCalorieCompareResult): string {
  // Never encode custom food names into URL!
  const resultLines = res.ranked.map((r, idx) => {
    const label = r.item.isCustom ? `自訂食物${idx + 1}` : r.item.name;
    const tag = r.isHighest ? '(最高)' : '';
    const portionLabel = getPortionLabel(r.item.portion);
    return `${r.rank}. ${label}${tag}(${portionLabel})：${formatRange(r.item.minKcal, r.item.maxKcal)}`;
  });
  const headline = res.allSimilar ? '估算熱量相若' : `最高相差約 ${res.diffMid} kcal`;

  return buildResultShareText({
    icon: '🍜',
    title: '香港食物卡路里對照',
    resultText: `${resultLines.join('\n')}\n一餐加埋：${res.totalRangeText}\n${headline}`,
    cta: '你都可以即刻對照：',
    slug: 'hk-food-calories',
    url: '/tools/hk-food-calories/',
  });
}
