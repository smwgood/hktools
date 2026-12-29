import type { ToolItem } from '../data/tools';

/**
 * 固定工具次序(50款已定死，禁止隨機重排；對外介面唔公開標示「熱門」字眼)。
 * 頂2款：split-bill、furniture-lift-check。
 * 未來新增工具(未列入此表)會自動插到第3位，舊工具順次後移。
 */
export const FIXED_TOOL_ORDER: readonly string[] = [
  'split-bill',
  'furniture-lift-check',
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

export const DEFAULT_HOT_TOOL_IDS: readonly string[] = FIXED_TOOL_ORDER.slice(0, 2);

/**
 * 按 FIXED_TOOL_ORDER 嚴格排序：
 * 1) 頂2款(split-bill、furniture-lift-check)固定置頂。
 * 2) 未列入 FIXED_TOOL_ORDER 嘅新工具自動排第3位起(較遲加入陣列者行先)。
 * 3) 其餘舊工具按 FIXED_TOOL_ORDER 逐位排列。
 */
export function orderToolsHotPlusNewest(
  tools: ToolItem[],
  fixedOrder: readonly string[] = FIXED_TOOL_ORDER,
  pinnedCount = 2
): ToolItem[] {
  const toolIndexMap = new Map<string, number>();
  tools.forEach((t, idx) => toolIndexMap.set(t.id, idx));

  const fixedIndexMap = new Map<string, number>();
  fixedOrder.forEach((id, idx) => fixedIndexMap.set(id, idx));

  const pinnedIds = fixedOrder.slice(0, pinnedCount);
  const pinned: ToolItem[] = [];
  const seen = new Set<string>();

  for (const id of pinnedIds) {
    const found = tools.find((t) => t.id === id);
    if (found && !seen.has(found.id)) {
      pinned.push(found);
      seen.add(found.id);
    }
  }

  const newTools = tools
    .filter((t) => !seen.has(t.id) && !fixedIndexMap.has(t.id))
    .sort((a, b) => (toolIndexMap.get(b.id) ?? 0) - (toolIndexMap.get(a.id) ?? 0));

  newTools.forEach((t) => seen.add(t.id));

  const fixedRest = tools
    .filter((t) => !seen.has(t.id))
    .sort((a, b) => (fixedIndexMap.get(a.id) ?? Infinity) - (fixedIndexMap.get(b.id) ?? Infinity));

  return [...pinned, ...newTools, ...fixedRest];
}
