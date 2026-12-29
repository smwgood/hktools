import type { ToolMeta } from '../data/tools';

/**
 * 手動熱門置頂候選清單(launch有足夠GA4數據前使用；對外介面唔公開標示「熱門」字眼)
 */
export const DEFAULT_HOT_TOOL_IDS: readonly string[] = [
  'split-bill',
  'furniture-lift-check',
  'hotpot-planner',
  'lai-see-budget',
  'unit-price',
  'whatsapp-link',
  'mark-six-random',
  'message-template-generator',
  'festival-banquet',
  'amount-in-words',
];

/**
 * 將工具清單排序為「2款熱門 + 其餘最新優先」(去重並順延補齊)。
 * 若個別工具未設定日期，會以 tools.ts 陣列尾端(較遲新增)排先。
 */
export function orderToolsHotPlusNewest(
  tools: ToolMeta[],
  hotIds: readonly string[] = DEFAULT_HOT_TOOL_IDS,
  hotCount = 2
): ToolMeta[] {
  const indexMap = new Map<string, number>();
  tools.forEach((t, idx) => indexMap.set(t.id, idx));

  const picked: ToolMeta[] = [];
  const seen = new Set<string>();

  for (const id of hotIds) {
    if (picked.length >= hotCount) break;
    const found = tools.find((t) => t.id === id && t.ready);
    if (found && !seen.has(found.id)) {
      picked.push(found);
      seen.add(found.id);
    }
  }

  const rest = tools
    .filter((t) => !seen.has(t.id))
    .sort((a, b) => {
      // Newer tools (later added index in TOOLS) come first
      return (indexMap.get(b.id) ?? 0) - (indexMap.get(a.id) ?? 0);
    });

  return [...picked, ...rest];
}
