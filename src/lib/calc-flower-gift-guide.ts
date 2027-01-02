import { buildShareUrl } from './share';

export type FlowerOccasionId =
  | 'birthday'
  | 'anniversary'
  | 'proposal'
  | 'mothers-day'
  | 'hospital'
  | 'opening'
  | 'funeral'
  | 'grave-sweeping'
  | 'graduation'
  | 'apology';

export interface FlowerCardCopy {
  label: string;
  text: string;
}

export interface FlowerOccasion {
  id: FlowerOccasionId;
  label: string;
  suitable: string;
  firstFlower: string;
  color: string;
  avoid: string;
  countHint: string;
  cardsTitle: string;
  cards: FlowerCardCopy[];
  note?: string;
  checklist?: string[];
  showRoseTable?: boolean;
}

export interface RoseCountMeaning {
  count: number;
  meaning: string;
}

export interface FlowerMeaningRow {
  flower: string;
  meaning: string;
}

export const FLOWER_MEANING_TABLE: FlowerMeaningRow[] = [
  { flower: '紅玫瑰', meaning: '熱情、我愛你' },
  { flower: '粉紅玫瑰', meaning: '初戀、溫柔' },
  { flower: '白玫瑰', meaning: '純潔、尊敬' },
  { flower: '黃玫瑰', meaning: '友誼、祝福，唔好送俾另一半' },
  { flower: '百合', meaning: '百年好合、祝福' },
  { flower: '康乃馨', meaning: '母愛、感恩' },
  { flower: '向日葵', meaning: '陽光、祝福、畢業' },
  { flower: '鬱金香', meaning: '愛的表白、優雅' },
  { flower: '繡球花', meaning: '團圓、美滿' },
  { flower: '滿天星', meaning: '思念、陪襯' },
  { flower: '蘭花', meaning: '高貴、敬意，啱開張同長輩' },
  { flower: '菊花', meaning: '悼念、拜山掃墓，唔好送生日同探病' },
];

export const ROSE_COUNT_TABLE: RoseCountMeaning[] = [
  { count: 1, meaning: '一心一意' },
  { count: 3, meaning: '我愛你' },
  { count: 6, meaning: '順順利利' },
  { count: 9, meaning: '長長久久' },
  { count: 11, meaning: '一心一意只愛你一個' },
  { count: 19, meaning: '一生一世' },
  { count: 33, meaning: '三生三世' },
  { count: 99, meaning: '天長地久' },
  { count: 999, meaning: '無盡嘅愛' },
];

export const FLOWER_OCCASIONS: FlowerOccasion[] = [
  {
    id: 'birthday',
    label: '生日',
    suitable: '向日葵、太陽花、粉紅玫瑰、繡球花，顏色鮮明',
    firstFlower: '向日葵',
    color: '顏色鮮明',
    avoid: '全白花束同菊花',
    countHint: '1束(或按玫瑰支數表揀6支、9支、11支)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '生日快樂，祝你身體健康，日日都咁開心。' },
      { label: '書面中文', text: '生日快樂，祝身體健康、心想事成。' },
      { label: '英文', text: 'Happy birthday. Wishing you health and happiness.' },
    ],
  },
  {
    id: 'anniversary',
    label: '紀念日',
    suitable: '紅玫瑰、粉紅玫瑰、百合、鬱金香',
    firstFlower: '紅玫瑰',
    color: '紅色或粉紅色',
    avoid: '黃玫瑰',
    countHint: '可參考下方玫瑰支數表(例：9支、11支、19支、33支)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '多謝你一直陪住我，往後日子繼續一齊行。' },
      { label: '書面中文', text: '感謝一路相伴，願往後歲月繼續同行。' },
      { label: '英文', text: 'Thank you for always being by my side.' },
    ],
    showRoseTable: true,
  },
  {
    id: 'proposal',
    label: '求婚',
    suitable: '紅玫瑰(支數見玫瑰支數表)',
    firstFlower: '紅玫瑰',
    color: '紅色',
    avoid: '黃玫瑰同白菊',
    countHint: '常見揀11支、33支或99支(見下方玫瑰支數表)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '我想同你一齊行落去，你願意嫁畀我嗎？' },
      { label: '書面中文', text: '願與你共度餘生，你願意嫁給我嗎？' },
      { label: '英文', text: 'Will you marry me?' },
    ],
    showRoseTable: true,
  },
  {
    id: 'mothers-day',
    label: '母親節',
    suitable: '康乃馨、粉紅玫瑰、百合、繡球花',
    firstFlower: '康乃馨',
    color: '粉紅、暖色系',
    avoid: '全白',
    countHint: '1束(混搭主花及配花)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '媽，多謝你一直照顧我，母親節快樂，要身體健康。' },
      { label: '書面中文', text: '母親節快樂，感謝多年照顧，祝身體健康。' },
      { label: '英文', text: "Happy Mother's Day. Thank you for everything." },
    ],
  },
  {
    id: 'hospital',
    label: '探病',
    suitable: '淡色康乃馨、向日葵、小盆栽',
    firstFlower: '淡色康乃馨',
    color: '淡色柔和',
    avoid: '香氣太濃百合同花粉多嘅花',
    countHint: '細束或小盆栽(方便床頭擺放)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '祝你早日康復，唔使掛心其他嘢，休息多啲。' },
      { label: '書面中文', text: '祝早日康復，安心休養。' },
      { label: '英文', text: 'Wishing you a speedy recovery.' },
    ],
    note: '提示：送之前問醫院可唔可以收花(部分病房唔准擺放鮮花)。',
  },
  {
    id: 'opening',
    label: '開張',
    suitable: '花籃、蝴蝶蘭、向日葵、紅掌，紅金鮮明',
    firstFlower: '花籃',
    color: '紅金鮮明',
    avoid: '全白同菊花',
    countHint: '開張花籃1個/1對或蝴蝶蘭盆栽',
    cardsTitle: '賀詞三款',
    cards: [
      { label: '賀詞1', text: '開張大吉，生意興隆' },
      { label: '賀詞2', text: '客似雲來，財源廣進' },
      { label: '賀詞3', text: '鴻圖大展，大展拳腳' },
    ],
  },
  {
    id: 'funeral',
    label: '喪禮',
    suitable: '白菊、黃菊、白百合、白色花圈或花籃',
    firstFlower: '白菊',
    color: '白色/素色',
    avoid: '紅色鮮豔同祝賀字眼',
    countHint: '白色花圈或花籃1個(按宗教儀式安排)',
    cardsTitle: '輓詞三款',
    cards: [
      { label: '輓詞1', text: '沉痛悼念' },
      { label: '輓詞2', text: '音容宛在' },
      { label: '輓詞3', text: '永遠懷念' },
    ],
    note: '提示：唔肯定格式或忌諱，就問殯儀館或花店。',
  },
  {
    id: 'grave-sweeping',
    label: '拜山掃墓',
    suitable: '黃白菊花、百合、素色花束',
    firstFlower: '黃白菊花',
    color: '黃白素色',
    avoid: '紅玫瑰同祝賀卡片',
    countHint: '1至2束素色鮮花',
    cardsTitle: '心意字句參考',
    cards: [
      { label: '廣東話', text: '永遠懷念，保佑一家平安。' },
      { label: '書面中文', text: '謹此追思，永遠懷念。' },
      { label: '英文', text: 'Always remembered with love.' },
    ],
    checklist: ['鮮花', '香燭', '冥鏹', '金銀衣紙', '祭品', '水果', '飲品', '濕紙巾', '垃圾袋'],
    note: '提示：各墳場規矩以場地為準，拜完唔好留垃圾。',
  },
  {
    id: 'graduation',
    label: '畢業',
    suitable: '向日葵、太陽花、粉紅玫瑰、滿天星',
    firstFlower: '向日葵',
    color: '明亮鮮豔',
    avoid: '全白',
    countHint: '1束(方便影相拎喺手)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '恭喜畢業，前程似錦，做自己想做嘅事。' },
      { label: '書面中文', text: '恭喜畢業，祝前程似錦。' },
      { label: '英文', text: 'Congratulations on your graduation.' },
    ],
  },
  {
    id: 'apology',
    label: '道歉',
    suitable: '粉紅玫瑰、鬱金香、繡球花，顏色柔和',
    firstFlower: '粉紅玫瑰',
    color: '柔和粉彩',
    avoid: '紅玫瑰',
    countHint: '1束(簡潔唔太誇張)',
    cardsTitle: '卡片字參考',
    cards: [
      { label: '廣東話', text: '對唔住，今次係我唔啱，希望你俾次機會我改。' },
      { label: '書面中文', text: '對不起，這次是我不對，希望你能原諒。' },
      { label: '英文', text: 'I am sorry. I hope you can forgive me.' },
    ],
  },
];

export interface FlowerOrderInputs {
  recipient?: string;
  sender?: string;
  budget?: string;
  datePlace?: string;
  cardText?: string;
}

export function escapeHtml(str: string): string {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatCardWithNames(baseCard: string, recipient?: string, sender?: string): string {
  const r = (recipient || '').trim();
  const s = (sender || '').trim();
  const parts: string[] = [];
  if (r) parts.push(`${r}：`);
  parts.push(baseCard);
  if (s) parts.push(`\n— ${s}`);
  return parts.join('');
}

export function buildFloristOrderMessage(occasion: FlowerOccasion, inputs: FlowerOrderInputs = {}): string {
  const baseCard = inputs.cardText?.trim() || occasion.cards[0]?.text || '';
  const cardFinal = formatCardWithNames(baseCard, inputs.recipient, inputs.sender);
  const datePlace = (inputs.datePlace || '').trim() || '待定';
  const budgetLine = (inputs.budget || '').trim() ? `。預算：${inputs.budget!.trim()}` : '';
  const cardPunct = /[。？！?!\.]$/.test(cardFinal) ? '' : '。';
  return `你好，我想訂一束花。場合：${occasion.label}。花款：${occasion.firstFlower}。顏色：${occasion.color}。支數：${occasion.countHint}${budgetLine}。卡片寫：${cardFinal}${cardPunct}送花日期地點：${datePlace}。唔該報價同確認送貨時間。`;
}

/**
 * Clean public share text: includes occasion and flower recommendation ONLY.
 * Never includes recipient name, sender name, address, phone, date, location, or budget.
 */
export function buildFlowerShareText(occasion: FlowerOccasion): string {
  const shareUrl = buildShareUrl('/tools/flower-gift-guide/', 'flower-gift-guide');
  return `送花唔好送錯(${occasion.label})\n適合：${occasion.suitable}\n避免：${occasion.avoid}\n${shareUrl}`;
}
