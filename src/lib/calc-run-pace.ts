export type PaceCalcMode = 'find-pace' | 'find-time';

export interface RunPaceResult {
  distanceKm: number;
  totalSeconds: number;
  paceSecondsPerKm: number;
  speedKmh: number;
  formattedTime: string;
  formattedPace: string;
  splits: {
    label: string;
    distanceKm: number;
    formattedTime: string;
  }[];
}

export const RACE_PRESETS = [
  { label: '5K', distanceKm: 5 },
  { label: '10K', distanceKm: 10 },
  { label: '半馬', distanceKm: 21.0975 },
  { label: '全馬', distanceKm: 42.195 },
] as const;

function sanitizePositive(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatPace(paceSecondsPerKm: number): string {
  if (!Number.isFinite(paceSecondsPerKm) || paceSecondsPerKm <= 0) return '0:00';
  const rounded = Math.round(paceSecondsPerKm);
  const min = Math.floor(rounded / 60);
  const sec = rounded % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export function toTotalSeconds(hours: number, minutes: number, seconds: number): number {
  const h = sanitizePositive(hours);
  const m = sanitizePositive(minutes);
  const s = sanitizePositive(seconds);
  return Math.round(h * 3600 + m * 60 + s);
}

/**
 * 已知距離＋目標時間 → 計算配速、時速與常見賽程預測
 */
export function calcPaceFromTime(distanceKm: number, totalSeconds: number): RunPaceResult {
  const dist = sanitizePositive(distanceKm);
  const secs = sanitizePositive(totalSeconds);

  if (dist === 0 || secs === 0) {
    return {
      distanceKm: dist,
      totalSeconds: secs,
      paceSecondsPerKm: 0,
      speedKmh: 0,
      formattedTime: formatDuration(secs),
      formattedPace: '0:00',
      splits: [],
    };
  }

  const paceSecondsPerKm = secs / dist;
  const speedKmh = Math.round((dist / (secs / 3600)) * 100) / 100;

  return {
    distanceKm: dist,
    totalSeconds: Math.round(secs),
    paceSecondsPerKm,
    speedKmh,
    formattedTime: formatDuration(secs),
    formattedPace: formatPace(paceSecondsPerKm),
    splits: RACE_PRESETS.map((preset) => ({
      label: preset.label,
      distanceKm: preset.distanceKm,
      formattedTime: formatDuration(paceSecondsPerKm * preset.distanceKm),
    })),
  };
}

/**
 * 已知距離＋目標配速（秒／公里） → 計算完賽時間與時速
 */
export function calcTimeFromPace(distanceKm: number, paceSecondsPerKm: number): RunPaceResult {
  const dist = sanitizePositive(distanceKm);
  const pace = sanitizePositive(paceSecondsPerKm);

  if (dist === 0 || pace === 0) {
    return {
      distanceKm: dist,
      totalSeconds: 0,
      paceSecondsPerKm: pace,
      speedKmh: 0,
      formattedTime: '00:00',
      formattedPace: formatPace(pace),
      splits: [],
    };
  }

  const totalSeconds = Math.round(dist * pace);
  const speedKmh = Math.round((3600 / pace) * 100) / 100;

  return {
    distanceKm: dist,
    totalSeconds,
    paceSecondsPerKm: pace,
    speedKmh,
    formattedTime: formatDuration(totalSeconds),
    formattedPace: formatPace(pace),
    splits: RACE_PRESETS.map((preset) => ({
      label: preset.label,
      distanceKm: preset.distanceKm,
      formattedTime: formatDuration(pace * preset.distanceKm),
    })),
  };
}
