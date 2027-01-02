export type EatCategory = 'rice' | 'noodles' | 'cct' | 'light';
export type EatFilter = 'all' | EatCategory | 'not-too-full';
export type EatBudget = 'all' | 'cheap' | 'mid' | 'treat';
export type EatBudgetTier = 'cheap' | 'mid' | 'treat';

export interface EatOption {
  id: string;
  name: string;
  category: EatCategory;
  budget: EatBudgetTier;
  filling: 'full' | 'light';
  isCustom?: boolean;
}

export const EAT_CATEGORY_LABELS: Record<EatCategory, string> = {
  rice: '飯類',
  noodles: '麵類',
  cct: '茶餐廳',
  light: '輕食',
};

export const EAT_FILTER_LABELS: Array<{ id: EatFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'rice', label: '飯' },
  { id: 'noodles', label: '麵' },
  { id: 'cct', label: '茶餐廳' },
  { id: 'light', label: '輕食' },
  { id: 'not-too-full', label: '唔想食太飽' },
];

export const EAT_BUDGET_LABELS: Record<EatBudgetTier, string> = {
  cheap: '平平哋',
  mid: '中等',
  treat: '食好啲',
};

export const EAT_BUDGET_FILTERS: Array<{ id: EatBudget; label: string }> = [
  { id: 'all', label: '唔限預算' },
  { id: 'cheap', label: '平平哋' },
  { id: 'mid', label: '中等' },
  { id: 'treat', label: '食好啲' },
];

export const DEFAULT_EAT_OPTIONS: EatOption[] = [
  // 飯類 (9款)
  { id: 'rice-1', name: '兩餸飯', category: 'rice', budget: 'cheap', filling: 'full' },
  { id: 'rice-2', name: '燒味飯', category: 'rice', budget: 'cheap', filling: 'full' },
  { id: 'rice-3', name: '海南雞飯', category: 'rice', budget: 'mid', filling: 'full' },
  { id: 'rice-4', name: '咖喱飯', category: 'rice', budget: 'mid', filling: 'full' },
  { id: 'rice-5', name: '焗豬扒飯', category: 'rice', budget: 'mid', filling: 'full' },
  { id: 'rice-6', name: '滑蛋牛肉飯', category: 'rice', budget: 'cheap', filling: 'full' },
  { id: 'rice-7', name: '煲仔飯', category: 'rice', budget: 'treat', filling: 'full' },
  { id: 'rice-8', name: '韓式拌飯', category: 'rice', budget: 'mid', filling: 'full' },
  { id: 'rice-9', name: '日式丼飯', category: 'rice', budget: 'treat', filling: 'full' },

  // 麵類 (11款)
  { id: 'noodles-1', name: '雲吞麵', category: 'noodles', budget: 'cheap', filling: 'light' },
  { id: 'noodles-2', name: '車仔麵', category: 'noodles', budget: 'cheap', filling: 'full' },
  { id: 'noodles-3', name: '米線', category: 'noodles', budget: 'cheap', filling: 'full' },
  { id: 'noodles-4', name: '牛腩麵', category: 'noodles', budget: 'mid', filling: 'full' },
  { id: 'noodles-5', name: '擔擔麵', category: 'noodles', budget: 'mid', filling: 'full' },
  { id: 'noodles-6', name: '撈麵', category: 'noodles', budget: 'cheap', filling: 'light' },
  { id: 'noodles-7', name: '意粉', category: 'noodles', budget: 'mid', filling: 'full' },
  { id: 'noodles-8', name: '烏冬', category: 'noodles', budget: 'mid', filling: 'light' },
  { id: 'noodles-9', name: '拉麵', category: 'noodles', budget: 'treat', filling: 'full' },
  { id: 'noodles-10', name: '星洲炒米', category: 'noodles', budget: 'mid', filling: 'full' },
  { id: 'noodles-11', name: '海南雞撈麵', category: 'noodles', budget: 'mid', filling: 'full' },

  // 茶餐廳 (8款)
  { id: 'cct-1', name: '常餐', category: 'cct', budget: 'cheap', filling: 'full' },
  { id: 'cct-2', name: '沙嗲牛肉麵', category: 'cct', budget: 'cheap', filling: 'full' },
  { id: 'cct-3', name: '火腿通粉', category: 'cct', budget: 'cheap', filling: 'light' },
  { id: 'cct-4', name: '菠蘿油加奶茶', category: 'cct', budget: 'cheap', filling: 'light' },
  { id: 'cct-5', name: '西多士', category: 'cct', budget: 'cheap', filling: 'light' },
  { id: 'cct-6', name: '公司三文治', category: 'cct', budget: 'mid', filling: 'light' },
  { id: 'cct-7', name: '乾炒牛河', category: 'cct', budget: 'mid', filling: 'full' },
  { id: 'cct-8', name: '揚州炒飯', category: 'cct', budget: 'mid', filling: 'full' },

  // 輕食 (8款)
  { id: 'light-1', name: '沙律', category: 'light', budget: 'mid', filling: 'light' },
  { id: 'light-2', name: '三文治', category: 'light', budget: 'cheap', filling: 'light' },
  { id: 'light-3', name: '飯糰', category: 'light', budget: 'cheap', filling: 'light' },
  { id: 'light-4', name: '腸粉', category: 'light', budget: 'cheap', filling: 'light' },
  { id: 'light-5', name: '粥', category: 'light', budget: 'cheap', filling: 'light' },
  { id: 'light-6', name: '湯加麵包', category: 'light', budget: 'mid', filling: 'light' },
  { id: 'light-7', name: '壽司', category: 'light', budget: 'treat', filling: 'light' },
  { id: 'light-8', name: '越南春卷', category: 'light', budget: 'mid', filling: 'light' },
];

export interface EatFilterCriteria {
  filter: EatFilter;
  budget: EatBudget;
  excludedCategories: EatCategory[];
  customOptions?: EatOption[];
  excludeYesterdayName?: string;
}

export function filterEatOptions(
  criteria: EatFilterCriteria,
  baseOptions: EatOption[] = DEFAULT_EAT_OPTIONS
): EatOption[] {
  const excludedSet = new Set(criteria.excludedCategories);
  const all = [...baseOptions, ...(criteria.customOptions ?? [])];

  return all.filter((item) => {
    if (excludedSet.has(item.category)) return false;

    if (criteria.filter === 'not-too-full') {
      if (item.filling !== 'light') return false;
    } else if (criteria.filter !== 'all') {
      if (item.category !== criteria.filter) return false;
    }

    if (criteria.budget !== 'all' && item.budget !== criteria.budget) {
      return false;
    }

    return true;
  });
}

export function pickRandomEatOption(
  pool: EatOption[],
  lastId?: string | null,
  excludeName?: string | null,
  rng: () => number = Math.random
): EatOption | null {
  if (pool.length === 0) return null;

  let candidates = pool;
  if (excludeName) {
    const withoutYesterday = candidates.filter((item) => item.name !== excludeName);
    if (withoutYesterday.length > 0) {
      candidates = withoutYesterday;
    }
  }

  if (lastId && candidates.length > 1) {
    const withoutLast = candidates.filter((item) => item.id !== lastId);
    if (withoutLast.length > 0) {
      candidates = withoutLast;
    }
  }

  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
  const idx = Math.floor(clamped * candidates.length);
  return candidates[idx] ?? candidates[0];
}

export function formatEatOptionMeta(item: EatOption): string {
  const catLabel = item.isCustom ? `自訂/${EAT_CATEGORY_LABELS[item.category]}` : EAT_CATEGORY_LABELS[item.category];
  const budgetLabel = EAT_BUDGET_LABELS[item.budget];
  const fillingLabel = item.filling === 'light' ? '唔會太飽' : '比較飽肚';
  return `${catLabel} / ${budgetLabel} / ${fillingLabel}`;
}

import { buildShareUrl } from './share';

export function buildEatShareText(item: EatOption): string {
  const shareUrl = buildShareUrl('/tools/what-to-eat-today/', 'what-to-eat-today');
  if (item.isCustom) {
    return `今日食乜好｜唔使諗，撳一下隨機揀今日食乜\n${shareUrl}`;
  }
  return `今日食乜好：${item.name}(${formatEatOptionMeta(item)})\n${shareUrl}`;
}
