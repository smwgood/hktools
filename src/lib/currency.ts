/**
 * 共用港幣金額格式化工具
 * 預設規則(適用於只涉及港幣嘅頁面及非精確尾數模式)：
 * - 統一用 $，唔加 HK$
 * - 整數唔顯示 .00 (例：27500 -> $275)
 * - 有毫無仙顯示一位小數 (例：8880 -> $88.8)
 * - 有仙先顯示兩位小數 (例：8885 -> $88.85)
 * - 負數符號放最前 (例：-2500 -> -$25)
 *
 * fixed2 = true (只用於「精確至仙」模式)：
 * - 固定兩位小數 (例：27500 -> $275.00，3334 -> $33.34)
 */
export function formatHkdCents(
  cents: number,
  opts?: { fixed2?: boolean }
): string {
  const safe = Math.round(Number.isFinite(cents) ? cents : 0);
  const sign = safe < 0 ? '-' : '';
  const absCents = Math.abs(safe);
  const absVal = absCents / 100;

  if (opts?.fixed2) {
    return `${sign}$${absVal.toLocaleString('en-HK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  if (absCents % 100 === 0) {
    return `${sign}$${Math.round(absVal).toLocaleString('en-HK')}`;
  }

  if (absCents % 10 === 0) {
    return `${sign}$${absVal.toLocaleString('en-HK', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}`;
  }

  return `${sign}$${absVal.toLocaleString('en-HK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatHkdAmount(
  amount: number,
  opts?: { fixed2?: boolean }
): string {
  if (!Number.isFinite(amount)) return opts?.fixed2 ? '$0.00' : '$0';
  return formatHkdCents(Math.round(amount * 100), opts);
}
