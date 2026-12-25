export const TAP_PRESETS: string[] = [
  '今日忍住唔鬧人',
  '放工倒數',
  '深呼吸',
];

export function incrementCount(current: number): number {
  const safe = Number.isFinite(current) && current >= 0 ? Math.floor(current) : 0;
  return safe + 1;
}

export function decrementCount(current: number): number {
  const safe = Number.isFinite(current) && current >= 0 ? Math.floor(current) : 0;
  return Math.max(0, safe - 1);
}

export function buildTapSummaryText(title: string, count: number): string {
  const safeTitle = title.trim() || '自訂計次';
  const safeCount = Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
  return `${safeTitle}：${safeCount}次`;
}
