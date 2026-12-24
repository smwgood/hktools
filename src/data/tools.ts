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
  '慳錢格價',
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
    ready: false,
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
    ready: false,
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
    ready: false,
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
    ready: false,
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
