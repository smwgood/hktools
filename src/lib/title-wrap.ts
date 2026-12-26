/**
 * Trailing compound nouns/units kept together (white-space: nowrap)
 * so CJK tool titles never strand a single orphan character on the last line
 * on narrow mobile screens (360px/390px) or 2-column signature cards.
 * Ordered longest-first so more specific suffixes match before shorter ones.
 */
export const TITLE_KEEP_SUFFIXES: readonly string[] = [
  '尺寸檢查',
  '訊息範本',
  '提醒清單',
  '計數機',
  '換算機',
  '估算機',
  '檢查器',
  '生成器',
  '對照表',
  '分帳機',
  '計次器',
  '份量',
  '換算',
  '對照',
];

export interface SplitTitle {
  head: string;
  tail: string;
}

export function splitTitleNoOrphan(title: string): SplitTitle {
  for (const suffix of TITLE_KEEP_SUFFIXES) {
    if (title.length > suffix.length && title.endsWith(suffix)) {
      return {
        head: title.slice(0, title.length - suffix.length),
        tail: suffix,
      };
    }
  }
  return { head: title, tail: '' };
}
