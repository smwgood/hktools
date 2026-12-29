/**
 * 大字溝通卡純邏輯(常用句、字體縮放限制、自訂句整理、純工具連結分享)
 * 用戶輸入嘅文字只存本機瀏覽器，絕不上傳、唔入URL、唔傳GA4。
 */
import { buildToolShareText } from './share';

export const BTC_STORAGE_KEY = 'hktools:big-text-custom-phrases';
export const BTC_FONT_MIN = 28;
export const BTC_FONT_MAX = 140;
export const BTC_FONT_STEP = 12;
export const BTC_FONT_DEFAULT = 56;
export const BTC_MAX_CUSTOM_PHRASES = 30;
export const BTC_MAX_PHRASE_LENGTH = 80;

export const DEFAULT_QUICK_PHRASES: readonly string[] = [
  '唔該，我聽唔到，請寫低俾我睇。',
  '唔該借借。',
  '唔該去呢個地址。',
  '唔該，呢度停車。',
  '唔該，呢個站點去？',
  '我想食呢個，唔該。',
  '唔該埋單。',
  '我唔舒服，想睇醫生。',
  '我係嚟覆診嘅。',
  '唔該幫我打電話俾屋企人。',
  '多謝你。',
];

export type ContrastTheme = 'light' | 'dark';

export function clampFontSize(size: number, delta = 0): number {
  const base = Number.isFinite(size) ? size : BTC_FONT_DEFAULT;
  return Math.min(BTC_FONT_MAX, Math.max(BTC_FONT_MIN, Math.round(base + delta)));
}

export function normalizePhrase(raw: string): string {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, BTC_MAX_PHRASE_LENGTH);
}

export function addCustomPhrase(list: readonly string[], raw: string): { list: string[]; added: boolean; error?: string } {
  const text = normalizePhrase(raw);
  if (!text) {
    return { list: [...list], added: false, error: '請先輸入常用句內容' };
  }
  if (list.includes(text)) {
    return { list: [...list], added: false, error: '呢句已經喺常用句入面' };
  }
  if (list.length >= BTC_MAX_CUSTOM_PHRASES) {
    return { list: [...list], added: false, error: `最多只可儲存${BTC_MAX_CUSTOM_PHRASES}句自訂常用句` };
  }
  return { list: [text, ...list], added: true };
}

export function removeCustomPhrase(list: readonly string[], index: number): string[] {
  if (index < 0 || index >= list.length) return [...list];
  return list.filter((_, i) => i !== index);
}

export function parseStoredPhrases(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is string => typeof x === 'string')
      .map(normalizePhrase)
      .filter((s) => s.length > 0)
      .slice(0, BTC_MAX_CUSTOM_PHRASES);
  } catch {
    return [];
  }
}

export function getBigTextToolShareText(): string {
  return buildToolShareText({
    id: 'big-text-card',
    title: '大字溝通卡',
    shortDesc: '打字變大字全屏俾人睇，聽唔到講唔到都溝通到',
    url: '/tools/big-text-card/',
  });
}
