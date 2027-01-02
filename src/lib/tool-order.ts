import type { ToolItem } from '../data/tools';

/**
 * 全站定死工具次序(共50款；頂2款唔公開標示「熱門」)。
 * - 以後新增未列喺呢份清單嘅工具，會自動插喺第3位(頂2款之後)，舊工具順延。
 * - 唔准再隨機排序。
 */
export const LOCKED_TOOL_ORDER: readonly string[] = [
  'split-bill',
  'furniture-lift-check',
  'ghost-leg',
  'parking-cost',
  'sic-bo-odds',
  'flower-gift-guide',
  'what-to-eat-today',
  'job-package-compare',
  'big-text-card',
  'weight-converter',
  'hotel-cost-calc',
  'run-pace',
  'team-balancer',
  'festival-banquet',
  'wedding-banquet',
  'salary-percent',
  'moving-box-calc',
  'amount-in-words',
  'discount-stack',
  'baggage-check',
  'scoreboard',
  'furniture-layout',
  'buffet-calc',
  'decision-wheel',
  'shoot-the-dragon-gate',
  'breathing-guide',
  'tap-counter',
  'lunar-calendar',
  'lai-see-budget',
  'mens-size',
  'feet-inch-calc',
  'message-template-generator',
  'recipe-scaler',
  'ring-size',
  'court-split',
  'area-converter',
  'hotpot-planner',
  'whatsapp-link',
  'mark-six-random',
  'paint-tile',
  'trip-budget',
  'cha-chaan-teng-order',
  'tau-ha-la',
  'dehumidifier-size',
  'tree-planting-intervals',
  'ac-btu',
  'bubble-wrap',
  'room-split-calc',
  'unit-price',
  'skincare-calc',
  'womens-size',
  'hk-food-calories',
  'power-estimator',
  'world-clock',
  'cake-size',
  'fx-calc',
  'volumetric-weight',
];

export const DEFAULT_HOT_TOOL_IDS: readonly string[] = LOCKED_TOOL_ORDER.slice(0, 2);

/**
 * 按定死次序排列工具清單：
 * - 頂2款固定係 LOCKED_TOOL_ORDER[0..1](split-bill、furniture-lift-check)
 * - 若有新增且未入 LOCKED_TOOL_ORDER 嘅工具，自動排喺第3位開始，舊工具順延
 * - 分類篩選亦保持同一相對次序
 */
export function orderToolsHotPlusNewest<T extends Pick<ToolItem, 'id' | 'ready'>>(
  tools: T[],
  lockedOrder: readonly string[] = LOCKED_TOOL_ORDER,
  pinnedTopCount = 2
): T[] {
  const rankMap = new Map<string, number>();
  lockedOrder.forEach((id, idx) => rankMap.set(id, idx));

  const readyOrAll = tools;
  const topIds = lockedOrder.slice(0, pinnedTopCount);
  const top: T[] = [];
  const seen = new Set<string>();

  for (const id of topIds) {
    const found = readyOrAll.find((t) => t.id === id);
    if (found && !seen.has(found.id)) {
      top.push(found);
      seen.add(found.id);
    }
  }

  // New tools not yet in LOCKED_TOOL_ORDER go right after top 2 (position #3 onward)
  const newTools = readyOrAll.filter((t) => !seen.has(t.id) && !rankMap.has(t.id));
  newTools.forEach((t) => seen.add(t.id));

  const rest = readyOrAll
    .filter((t) => !seen.has(t.id))
    .sort((a, b) => (rankMap.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rankMap.get(b.id) ?? Number.MAX_SAFE_INTEGER));

  return [...top, ...newTools, ...rest];
}
