import { CATEGORIES, getPublishedTools, type CategoryId, type CategoryMeta, type ToolItem } from '../data/tools';

export interface CategoryPageMeta extends CategoryMeta {
  url: string;
  intro: string;
  seoTitle: string;
  seoDesc: string;
}

export interface TagPageMeta {
  label: string;
  slug: string;
  url: string;
  intro: string;
  tools: ToolItem[];
  indexable: boolean; // >= 2 ready tools -> index + sitemap; 1 tool -> noindex
}

export const CATEGORY_INTROS: Record<CategoryId, { intro: string; seoDesc: string }> = {
  food: {
    intro: '約朋友食飯夾錢、打邊爐備料、做節買幾圍餸、蛋糕幾磅或者茶餐廳落單，呢度一次過搵齊實用工具，全部喺你部機即時運算，唔上傳任何資料。',
    seoDesc: '852Kit飲食聚會工具分類：AA制夾錢、打邊爐BBQ燒味份量、做節圍數、蛋糕磅數、茶餐廳落單紙同香港食物卡路里對照。',
  },
  travel: {
    intro: '計劃去旅行或者公幹，出發前計好機票行李三邊和、多地時差、外遊每日洗費同酒店連稅總額，落機即刻用匯率粗略換算，輕輕鬆鬆出發。',
    seoDesc: '852Kit旅遊出門工具分類：行李三邊和檢查、多地時差對照、外遊每日洗費、酒店連稅總額、夾酒店房錢同匯率換算。',
  },
  sports: {
    intro: '約波友打羽毛球、乒乓球或者跑步練課，呢度有隨機分隊器、場邊大字計分板、場租波錢分賬同配速換算，幫你慳返計數時間專心做運動。',
    seoDesc: '852Kit運動打波工具分類：波友隨機分隊器、場租波錢分帳、球類計分板同跑步配速換算，免登入即開即用。',
  },
  shopping: {
    intro: '行超市格價、藥妝買護膚品、網購計折上折同集運體積重，仲有戒指圈口同男女裝尺碼對照，幫你睇清邊樣最抵買、避免買錯size。',
    seoDesc: '852Kit購物格價工具分類：超市單位格價、多重折扣疊加、護膚品開封到期與每ml成本、集運體積重及尺碼圈口換算。',
  },
  home: {
    intro: '搬屋執嘢、買傢俬入𨋢、度尺訂造櫃、油漆地磚預算、冷氣匹數估算同家電耗電檢查，專為香港居住環境設計，方便裝修同日常打理屋企。',
    seoDesc: '852Kit住屋家電工具分類：呎米坪面積換算、英呎吋厘米換算、傢俬入𨋢檢查、搬屋紙箱、油漆地磚、冷氣匹數同家電耗電。',
  },
  utils: {
    intro: '日常用得著嘅快捷小幫手：中英文金額大寫寫支票、WhatsApp免存號碼直開、農曆西曆互換、利是預算、數日子唔好數錯同港式斤兩換算。',
    seoDesc: '852Kit日常工具分類：中英文金額大寫、WhatsApp免存號碼、農曆西曆互換、利是預算、數日子同港式斤兩換算。',
  },
  relax: {
    intro: '攰咗、煩咗或者選擇困難嗰陣，入嚟唞一唞：呼吸引導慢落嚟、撳泡泡紙、敲吓木魚，或者轉個決定輪盤同計吓射龍門機會。',
    seoDesc: '852Kit唞吓啦工具分類：呼吸引導、減壓泡泡紙、敲擊計次、決定輪盤同啤牌射龍門機會計算。',
  },
};

/** 舊英文 tag slug 對照表(保留供 301 轉址與測試使用) */
export const TAG_LEGACY_SLUG_MAP: Record<string, string> = {
  '夾錢分賬': 'split-bill',
  '聚會': 'party',
  '打波': 'ball-games',
  '慳錢格價': 'price-compare',
  '搬屋裝修': 'home-renovation',
  '快捷工具': 'quick-tools',
  '煮嘢食': 'cooking',
  '網購': 'online-shopping',
  '旅遊': 'travel',
  '唞吓啦': 'relax',
  '飲食': 'dining',
  '跑步': 'running',
  '日常': 'daily',
};

export const TAG_SLUG_MAP: Record<string, string> = Object.fromEntries(
  Object.keys(TAG_LEGACY_SLUG_MAP).map((label) => [label, label])
);

export const TAG_INTROS: Record<string, string> = {
  '夾錢分賬': '收錄同朋友食飯、打波、住酒店夾錢結算嘅小工具，幫你清晰計清每份應付金額同轉賬明細。',
  '聚會': '約班朋友飯局、打邊爐、BBQ或者做節聚會用得著嘅份量估算、分賬同破冰工具。',
  '打波': '香港波友約場打羽毛球、乒乓球或者籃球用嘅隨機分隊、場租分賬同大字計分板工具。',
  '慳錢格價': '幫你比較超市單位價、多重折扣疊加、每ml成本同折數，買嘢之前計清楚最抵價錢。',
  '搬屋裝修': '香港搬屋、訂造傢俬、度尺裝修常用嘅面積、英呎吋、入𨋢檢查、紙箱同油漆地磚工具。',
  '快捷工具': '即開即用、唔使登入嘅日常小幫手，處理支票大寫、WhatsApp免存號碼同日期換算等瑣事。',
  '煮嘢食': '入廚備料常用嘅食譜份量縮放同港式斤兩換算工具，照顧香港人常見食材單位。',
  '網購': '網購落單必備嘅多重折扣疊加、集運體積重、戒指圈口同男女裝尺碼換算工具。',
  '旅遊': '香港人外遊常用嘅行李尺寸檢查、多地時差、酒店連稅總額、外遊洗費同匯率粗略換算工具。',
  '唞吓啦': '壓力大或者想放空嗰陣用嘅舒壓同趣味小工具，純前端運作，唔儲存任何紀錄。',
  '飲食': '日常外出飲食同聚餐用得著嘅實用估算工具，協助了解大約洗費同回本進度。',
  '今日食乜': '午餐晚餐唔知食乜，撳一下隨機幫你揀。',
  '午餐揀乜': '同事朋友一齊揀午餐，唔使再估估下。',
  '送花': '唔同場合送咩花避咩色，唔好送錯。',
  '花語': '玫瑰支數同常見花語意思對照。',
  '大細機會': '大細圍骰真實機會同紙面賠率對比。',
  '骰子遊戲': '骰子遊戲機會同賠付倍數客觀對比。',
  '泊車收費': '計停車場欠幾多錢同幾點前走唔加錢。',
  '停車場': '泊車收費封頂夜泊點計，一次過搞清楚。',
  '畫鬼腳': '自己加線跟線揭曉，邊個中邊個自己睇。',
  '做決定': '小事做決定，個人多人隊制都玩得。',
  '酒水': '婚宴或聚會籌備酒水數量估算工具，按人數同飲酒比例預備紅酒、白酒、啤酒同汽水。',
  '婚宴': '香港酒樓/酒店婚宴籌備小工具，方便計圍數、主家席、酒水、敬酒、回禮同開瓶費。',
  '擺位': '香港細單位傢俬擺位與平面圖規劃工具，拖放檢查撞位同通道闊度。',
  '細單位': '專為香港公屋、居屋、私樓細房及開放式單位設計嘅空間規劃小工具。',
  '跑步': '專為跑友設計嘅簡單配速同完賽時間換算工具，支援常見距離快捷選擇。',
  '打牌': '朋友聚會打牌消遣計分小工具，只供娛樂參考，唔鼓勵賭博。',
  '大字溝通': '打字即變大字全屏顯示嘅即時溝通工具，適合嘈吵環境、搭車、落單同覆診使用。',
  '無障礙': '方便長者及聽障、語障朋友使用嘅高對比大字溝通工具，文字只存本機。',
  '轉工比較': '比較兩份工月薪、花紅、工時、交通、WFH同年假嘅實用工具，幫你睇清真實每小時收入。',
  '人工package': '計算保證年薪、預期年薪、試用期第一年同打和月薪，唔計稅同MPF。',
  '日常': '貼近香港日常生活嘅實用查詢同管理小工具，方便快速計數同記錄參考。',
};

export function getCategoryPages(): CategoryPageMeta[] {
  return CATEGORIES.map((cat) => {
    const extra = CATEGORY_INTROS[cat.id];
    return {
      ...cat,
      url: `/categories/${cat.id}/`,
      intro: extra.intro,
      seoTitle: cat.label.endsWith('工具') ? `${cat.label} | 852Kit` : `${cat.label}工具 | 852Kit`,
      seoDesc: extra.seoDesc,
    };
  });
}

export function getReadyToolsByCategory(catId: CategoryId): ToolItem[] {
  return getPublishedTools().filter((t) => t.category === catId || t.secondaryCategory === catId);
}

export function getTagSlug(tagLabel: string): string {
  return TAG_SLUG_MAP[tagLabel] ?? tagLabel.trim();
}

export function getTagPages(): TagPageMeta[] {
  const map = new Map<string, ToolItem[]>();
  for (const tool of getPublishedTools()) {
    for (const tag of tool.tags) {
      if (!map.has(tag)) map.set(tag, []);
      map.get(tag)!.push(tool);
    }
  }
  const pages: TagPageMeta[] = [];
  for (const [label, tools] of map.entries()) {
    const slug = getTagSlug(label);
    pages.push({
      label,
      slug,
      url: `/tag/${slug}/`,
      intro:
        TAG_INTROS[label] ??
        `收錄與「${label}」相關嘅香港日常實用小工具，全部喺你部機計算，免登入即開即用。`,
      tools,
      indexable: tools.length >= 2,
    });
  }
  return pages.sort((a, b) => b.tools.length - a.tools.length || a.slug.localeCompare(b.slug));
}

export function countChars(text: string): number {
  return Array.from(text.trim()).length;
}
