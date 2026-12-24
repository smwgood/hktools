export type DataUnit = 'KB' | 'MB' | 'GB' | 'TB' | 'PB';
export type DataBase = 1024 | 1000;

export const DATA_UNITS: DataUnit[] = ['KB', 'MB', 'GB', 'TB', 'PB'];

const UNIT_INDEX: Record<DataUnit, number> = {
  KB: 1,
  MB: 2,
  GB: 3,
  TB: 4,
  PB: 5,
};

export interface DataSizeResult {
  valid: boolean;
  bytes: number;
  base: DataBase;
  converted: Record<DataUnit, number>;
  transferSeconds: number | null;
  transferLabel: string;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 1) return '少於1秒';
  const totalSec = Math.round(seconds);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}日`);
  if (h > 0) parts.push(`${h}小時`);
  if (m > 0) parts.push(`${m}分鐘`);
  if (d === 0 && s > 0) parts.push(`${s}秒`);
  return parts.join('') || '0秒';
}

function roundSmart(n: number): number {
  if (n === 0) return 0;
  if (Math.abs(n) >= 1) return Math.round(n * 10000) / 10000;
  return Number(n.toPrecision(4));
}

export function calcDataSize(
  value: number,
  unit: DataUnit,
  base: DataBase,
  speedMbps: number
): DataSizeResult {
  const safeVal = Number.isFinite(value) && value >= 0 ? value : -1;
  if (safeVal < 0) {
    return {
      valid: false,
      bytes: 0,
      base,
      converted: { KB: 0, MB: 0, GB: 0, TB: 0, PB: 0 },
      transferSeconds: null,
      transferLabel: '—',
    };
  }

  const bytes = safeVal * base ** UNIT_INDEX[unit];
  const converted = {} as Record<DataUnit, number>;
  for (const u of DATA_UNITS) {
    converted[u] = roundSmart(bytes / base ** UNIT_INDEX[u]);
  }

  let transferSeconds: number | null = null;
  let transferLabel = '請輸入大於0嘅速率';
  if (Number.isFinite(speedMbps) && speedMbps > 0) {
    // Mbps = megabits per second (10^6 bits/s) -> bytes/s = speedMbps * 1e6 / 8
    const bytesPerSec = (speedMbps * 1_000_000) / 8;
    transferSeconds = bytes / bytesPerSec;
    transferLabel = safeVal === 0 ? '0秒' : formatDuration(transferSeconds);
  }

  return {
    valid: true,
    bytes,
    base,
    converted,
    transferSeconds,
    transferLabel,
  };
}
