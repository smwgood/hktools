export type CategoryId = 'food' | 'travel' | 'sports' | 'shopping' | 'home' | 'utils';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: string;
}

export interface ToolItem {
  id: string;
  title: string;
  shortDesc: string;
  category: CategoryId;
  tags: string[];
  keywords: string[];
  url: string;
  icon: string;
  featured: boolean;
  ready?: boolean;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: '飲食聚會', icon: '🍽️' },
  { id: 'travel', label: '旅遊出門', icon: '✈️' },
  { id: 'sports', label: '運動', icon: '🏃' },
  { id: 'shopping', label: '購物格價', icon: '🛒' },
  { id: 'home', label: '住屋家電', icon: '🏠' },
  { id: 'utils', label: '日常工具', icon: '🧰' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = {
  food: CATEGORIES[0],
  travel: CATEGORIES[1],
  sports: CATEGORIES[2],
  shopping: CATEGORIES[3],
  home: CATEGORIES[4],
  utils: CATEGORIES[5],
};

/** 精選橫向快捷標籤（控制在 8–12 粒高價值場景標籤內） */
export const FEATURED_TAGS: string[] = [
  '夾錢分帳',
  '聚會',
  '日本旅行',
  '假期',
  '網購',
  '慳錢格價',
  '煮嘢食',
  '跑步',
  '打波',
  '搬屋裝修',
  '快捷工具',
];

export const TOOLS: ToolItem[] = [
  {
    id: 'split-bill',
    title: 'AA 制夾錢神器',
    shortDesc: '計埋加一服務費、Tail 尾數進位，一鍵複製分帳明細',
    category: 'food',
    tags: ['夾錢分帳', '聚會'],
    keywords: ['夾錢', '加一', '埋單', '分帳', 'aa', 'payme', 'fps', 'split bill'],
    url: '/tools/split-bill/',
    icon: '🧾',
    featured: true,
    ready: true,
  },
  {
    id: 'jp-tax-free',
    title: '日本新制退稅計算機',
    shortDesc: '10% 與 8% 混合計算、¥5,000 門檻及手續費後實退港幣',
    category: 'travel',
    tags: ['日本旅行', '慳錢格價'],
    keywords: ['日本', '退稅', '免稅', 'tax free', '日圓', '円', '5000', '先付後退'],
    url: '/tools/jp-tax-free/',
    icon: '🇯🇵',
    featured: true,
    ready: true,
  },
  {
    id: 'run-pace',
    title: '跑步配速與完賽時間換算',
    shortDesc: '支援 5K／10K／半馬／全馬配速、時速與完賽時間互換',
    category: 'sports',
    tags: ['跑步'],
    keywords: ['配速', 'pace', '跑', '馬拉松', '10k', '半馬', '全馬', '完賽時間'],
    url: '/tools/run-pace/',
    icon: '🏃',
    featured: true,
    ready: true,
  },
  {
    id: 'court-split',
    title: '打波場租與波錢分帳機',
    shortDesc: '包場場租加波錢／雜費平均夾錢，支援進位與一鍵複製',
    category: 'sports',
    tags: ['打波', '夾錢分帳'],
    keywords: ['打波', '場租', '包場', '羽毛球', '籃球', '網球', '分帳', '夾錢', '波錢'],
    url: '/tools/court-split/',
    icon: '🏸',
    featured: true,
    ready: true,
  },
  {
    id: 'team-balancer',
    title: '波友隨機分隊器',
    shortDesc: '快速抽籤分隊、安排雙打拍檔與輪候次序',
    category: 'sports',
    tags: ['打波', '聚會'],
    keywords: ['分隊', '抽籤', '打波', '雙打', '拍檔', '分組', '隨機'],
    url: '/tools/team-balancer/',
    icon: '🎲',
    featured: false,
    ready: true,
  },
  {
    id: 'unit-price',
    title: '超市單位格價機',
    shortDesc: '比較唔同包裝、買二送一、第二件半價邊款最抵',
    category: 'shopping',
    tags: ['慳錢格價'],
    keywords: ['格價', '超市', '比較', '買二送一', '第二件半價', '抵唔抵'],
    url: '/tools/unit-price/',
    icon: '🏷️',
    featured: false,
    ready: true,
  },
  {
    id: 'area-converter',
    title: '呎／米／坪換算機',
    shortDesc: '平方呎、平方米、坪及常用長度即時雙向換算',
    category: 'home',
    tags: ['搬屋裝修'],
    keywords: ['面積', '呎', '米', '坪', '平方呎', '平方米', '吋', 'cm'],
    url: '/tools/area-converter/',
    icon: '📐',
    featured: false,
    ready: true,
  },
  {
    id: 'whatsapp-link',
    title: 'WhatsApp 免存號碼直開',
    shortDesc: '唔使加聯絡人直接開對話，方便搵送貨或裝修師傅',
    category: 'utils',
    tags: ['快捷工具'],
    keywords: ['whatsapp', 'wa', '免存', '聯絡人', '直接開', '送貨', '師傅'],
    url: '/tools/whatsapp-link/',
    icon: '💬',
    featured: false,
    ready: true,
  },
  {
    id: 'ac-btu',
    title: '冷氣機匹數估算機',
    shortDesc: '按面積、樓底、西斜及頂樓估算 BTU/h 同建議匹數',
    category: 'home',
    tags: ['搬屋裝修'],
    keywords: ['冷氣', '匹數', 'btu', '分體', '窗口機', '西斜', '頂樓', '裝修'],
    url: '/tools/ac-btu/',
    icon: '❄️',
    featured: false,
    ready: true,
  },
  {
    id: 'weight-converter',
    title: '港式斤兩／磅安士換算機',
    shortDesc: '司馬斤、司馬兩、磅、安士、克及街市單價即時對照',
    category: 'shopping',
    tags: ['慳錢格價'],
    keywords: ['斤兩', '司馬斤', '司馬兩', '磅', '安士', '街市', '海味', '重量', '換算'],
    url: '/tools/weight-converter/',
    icon: '⚖️',
    featured: false,
    ready: true,
  },
  {
    id: 'hk-holidays',
    title: '香港長假請假攻略計數機',
    shortDesc: '2027 年紅日倒數同「請幾日放幾日」連假攻略',
    category: 'travel',
    tags: ['旅遊', '假期'],
    keywords: ['紅日', '公眾假期', '請假', '連假', '長假', '攻略', '2027', '年假'],
    url: '/tools/hk-holidays/',
    icon: '📅',
    featured: false,
    ready: true,
  },
  {
    id: 'scoreboard',
    title: '球類計分板',
    shortDesc: '羽毛球 21 分／乒乓波 11 分大掣計分、發球提示及換場',
    category: 'sports',
    tags: ['打波'],
    keywords: ['計分', '計分板', '記分', '羽毛球', '乒乓波', '比賽', '打波', 'deuce'],
    url: '/tools/scoreboard/',
    icon: '🔢',
    featured: false,
    ready: true,
  },
  {
    id: 'volumetric-weight',
    title: '集運／寄件體積重計數機',
    shortDesc: '支援 /6000 集運及 /5000 國際快遞，即時比較實重與體積重',
    category: 'shopping',
    tags: ['網購', '慳錢格價'],
    keywords: ['集運', '體積重', '拋重', '材積', '淘寶', '運費', '6000', '5000', '寄件', '順豐'],
    url: '/tools/volumetric-weight/',
    icon: '📦',
    featured: false,
    ready: true,
  },
  {
    id: 'recipe-scaler',
    title: '食譜份量縮放機',
    shortDesc: '自動識別整數、小數及 1/2 分數，按人份比例即時換算',
    category: 'food',
    tags: ['煮嘢食'],
    keywords: ['食譜', '份量', '縮放', '煮嘢食', '烘焙', '人份', '分數', '材料'],
    url: '/tools/recipe-scaler/',
    icon: '🍳',
    featured: false,
    ready: true,
  },
  {
    id: 'image-compress',
    title: '純瀏覽器圖片壓縮／轉格式',
    shortDesc: '離線本地壓縮相片、限制尺寸及互轉 JPEG／WebP／PNG',
    category: 'utils',
    tags: ['快捷工具'],
    keywords: ['圖片壓縮', '壓縮相片', '轉格式', 'webp', 'jpeg', 'png', '縮圖', '離線'],
    url: '/tools/image-compress/',
    icon: '🖼️',
    featured: false,
    ready: true,
  },
  {
    id: 'world-clock',
    title: '多地時差與約時間對照表',
    shortDesc: '精確處理夏令時間，即時對照港、日、台、韓、英、美、澳時間',
    category: 'travel',
    tags: ['旅遊'],
    keywords: ['時差', '世界時間', '夏令時間', '約時間', '東京', '倫敦', '紐約', '悉尼'],
    url: '/tools/world-clock/',
    icon: '🌍',
    featured: false,
    ready: true,
  },
  {
    id: 'paint-tile',
    title: '油漆／牆紙／地磚用量計數機',
    shortDesc: '扣除門窗面積與計埋損耗，估算油漆升數、牆紙卷數與地磚盒數',
    category: 'home',
    tags: ['搬屋裝修'],
    keywords: ['油漆', '牆紙', '地磚', '瓷磚', '裝修', '損耗', '用量', '搬屋'],
    url: '/tools/paint-tile/',
    icon: '🪣',
    featured: false,
    ready: true,
  },
  {
    id: 'text-helper',
    title: '中文大寫金額／字數計數機',
    shortDesc: '支票／單據繁體大寫金額轉換，加中英文字數與行數統計',
    category: 'utils',
    tags: ['快捷工具'],
    keywords: ['大寫', '中文大寫', '支票', '金額', '字數', '字元', '行數'],
    url: '/tools/text-helper/',
    icon: '🔤',
    featured: false,
    ready: true,
  },
  {
    id: 'hotpot-planner',
    title: '打邊爐／BBQ 採購份量計數機',
    shortDesc: '按成人小童人數同用餐時長，估算肉類、丸類、菜同飲品份量',
    category: 'food',
    tags: ['聚會'],
    keywords: ['打邊爐', 'bbq', '燒烤', '火鍋', '採購', '份量', '聚會', '派對'],
    url: '/tools/hotpot-planner/',
    icon: '🍲',
    featured: false,
    ready: true,
  },
  {
    id: 'baggage-check',
    title: '航空公司行李尺寸／重量檢查器',
    shortDesc: '手提或寄艙行李喼三邊和與超重即時檢查，支援自訂上限',
    category: 'travel',
    tags: ['旅遊'],
    keywords: ['行李', '行李喼', '手提行李', '寄艙', '超重', '尺寸', '三邊和', '航空'],
    url: '/tools/baggage-check/',
    icon: '🧳',
    featured: false,
    ready: true,
  },
];

export function getRelatedTools(currentTool: ToolItem, limit = 3): ToolItem[] {
  const candidates = TOOLS.filter((t) => t.id !== currentTool.id && t.ready);
  const scored = candidates.map((tool) => {
    const sharedTags = tool.tags.filter((tag) => currentTool.tags.includes(tag)).length;
    const sameCategory = tool.category === currentTool.category ? 1 : 0;
    return { tool, score: sharedTags * 10 + sameCategory * 3 };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.tool);
}
