export type SportCalcMode = 'find-time' | 'find-pace' | 'find-distance';

export interface SplitRow {
  distanceKm: number;
  label: string;
  formattedTime: string;
}

export interface PaceFinishResult {
  valid: boolean;
  distanceKm: number;
  totalSeconds: number;
  paceSecondsPerKm: number;
  speedKmh: number;
  formattedTime: string;
  formattedPace: string;
  splits: SplitRow[];
}

export const SPORT_DISTANCE_PRESETS = [
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: '半馬', km: 21.0975 },
  { label: '全馬', km: 42.195 },
  { label: '單車 40K', km: 40 },
  { label: '單車 100K', km: 100 },
] as const;

function pos(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatPace(paceSecondsPerKm: number): string {
  if (!Number.isFinite(paceSecondsPerKm) || paceSecondsPerKm <= 0) return '0:00';
  const rounded = Math.round(paceSecondsPerKm);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function buildSplits(paceSecondsPerKm: number, totalDistanceKm: number): SplitRow[] {
  if (paceSecondsPerKm <= 0 || totalDistanceKm <= 0) return [];
  const step = totalDistanceKm >= 40 ? 10 : totalDistanceKm >= 15 ? 5 : 1;
  const rows: SplitRow[] = [];
  for (let d = step; d < totalDistanceKm; d += step) {
    rows.push({
      distanceKm: d,
      label: `${d} km`,
      formattedTime: formatDuration(paceSecondsPerKm * d),
    });
  }
  rows.push({
    distanceKm: Math.round(totalDistanceKm * 10000) / 10000,
    label: `終點 ${Math.round(totalDistanceKm * 100) / 100} km`,
    formattedTime: formatDuration(paceSecondsPerKm * totalDistanceKm),
  });
  return rows;
}

function emptyResult(): PaceFinishResult {
  return {
    valid: false,
    distanceKm: 0,
    totalSeconds: 0,
    paceSecondsPerKm: 0,
    speedKmh: 0,
    formattedTime: '00:00',
    formattedPace: '0:00',
    splits: [],
  };
}

export function calcFinishTime(distanceKm: number, paceSecondsPerKm: number): PaceFinishResult {
  const dist = pos(distanceKm);
  const pace = pos(paceSecondsPerKm);
  if (dist === 0 || pace === 0) return emptyResult();

  const totalSeconds = Math.round(dist * pace);
  const speedKmh = Math.round((3600 / pace) * 100) / 100;
  return {
    valid: true,
    distanceKm: Math.round(dist * 10000) / 10000,
    totalSeconds,
    paceSecondsPerKm: pace,
    speedKmh,
    formattedTime: formatDuration(totalSeconds),
    formattedPace: formatPace(pace),
    splits: buildSplits(pace, dist),
  };
}

export function calcAveragePace(distanceKm: number, totalSeconds: number): PaceFinishResult {
  const dist = pos(distanceKm);
  const secs = pos(totalSeconds);
  if (dist === 0 || secs === 0) return emptyResult();

  const pace = secs / dist;
  const speedKmh = Math.round((dist / (secs / 3600)) * 100) / 100;
  return {
    valid: true,
    distanceKm: Math.round(dist * 10000) / 10000,
    totalSeconds: Math.round(secs),
    paceSecondsPerKm: pace,
    speedKmh,
    formattedTime: formatDuration(secs),
    formattedPace: formatPace(pace),
    splits: buildSplits(pace, dist),
  };
}

export function calcDistance(paceSecondsPerKm: number, totalSeconds: number): PaceFinishResult {
  const pace = pos(paceSecondsPerKm);
  const secs = pos(totalSeconds);
  if (pace === 0 || secs === 0) return emptyResult();

  const dist = secs / pace;
  const speedKmh = Math.round((3600 / pace) * 100) / 100;
  return {
    valid: true,
    distanceKm: Math.round(dist * 100) / 100,
    totalSeconds: Math.round(secs),
    paceSecondsPerKm: pace,
    speedKmh,
    formattedTime: formatDuration(secs),
    formattedPace: formatPace(pace),
    splits: buildSplits(pace, dist),
  };
}
