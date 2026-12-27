/**
 * 共用加減掣數值夾限邏輯
 * - 細整數(0–20附近微調)可用加減掣或直接鍵盤輸入
 * - 抵達上下限時停止，唔會出負數或超過範圍
 */
export function clampStepperValue(
  currentRaw: string,
  delta: number,
  minVal: number | null,
  maxVal: number | null,
  step = 1
): number {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const parsed = Number(currentRaw);
  const base = Number.isFinite(parsed) && currentRaw.trim() !== '' ? parsed : (minVal ?? 0);
  let next = base + delta * safeStep;
  if (minVal !== null && Number.isFinite(minVal) && next < minVal) next = minVal;
  if (maxVal !== null && Number.isFinite(maxVal) && next > maxVal) next = maxVal;
  // Keep integer precision for integer steps
  if (Math.abs(safeStep - Math.round(safeStep)) < 1e-9) {
    return Math.round(next);
  }
  return Math.round(next * 100) / 100;
}

export function isAtStepperBound(
  currentRaw: string,
  bound: number | null,
  kind: 'min' | 'max'
): boolean {
  if (bound === null || !Number.isFinite(bound)) return false;
  if (currentRaw.trim() === '') return false;
  const parsed = Number(currentRaw);
  if (!Number.isFinite(parsed)) return false;
  return kind === 'min' ? parsed <= bound : parsed >= bound;
}
