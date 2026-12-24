export type PaceFinishMode = 'find-time' | 'find-pace' | 'find-distance';

export interface SplitRow {
  label: string;
  distanceKm: number;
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

export const DISTANCE_PRESETS = [
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: '半馬', km: 21.0975 },
  { label: '全馬', km: 42.195 },
  { label: '單車 40K', km: 40 },
  { label: '單車 100K', km: 100 },
] as const;

const SPLIT_MARKS = [
  { label: '1K', km: 1 },
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: '半馬 (21.1K)', km: 21.0975 },
  { label: '全馬 (42.2K)', km: 42.195 },
];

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

function positive(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function makeSplits(paceSec: number): SplitRow[] {
  if (paceSec <= 0) return [];
  return SPLIT_MARKS.map((mark) => ({
    label: mark.label,
    distanceKm: mark.km,
    formattedTime: formatDuration(paceSec * mark.km),
  }));
}

export function calcPaceFinish(
  mode: PaceFinishMode,
  distanceKm: number,
  totalSeconds: number,
  paceSecondsPerKm: number
): PaceFinishResult {
  const d = positive(distanceKm);
  const t = positive(totalSeconds);
  const p = positive(paceSecondsPerKm);

  let outD = 0;
  let outT = 0;
  let outP = 0;

  if (mode === 'find-time') {
    if (d === 0 || p === 0) {
      return { valid: false, distanceKm: 0, totalSeconds: 0, paceSecondsPerKm: 0, speedKmh: 0, formattedTime: '00:00', formattedPace: '0:00', splits: [] };
    }
    outD = d;
    outP = p;
    outT = Math.round(d * p);
  } else if (mode === 'find-pace') {
    if (d === 0 || t === 0) {
      return { valid: false, distanceKm: 0, totalSeconds: 0, paceSecondsPerKm: 0, speedKmh: 0, formattedTime: '00:00', formattedPace: '0:00', splits: [] };
    }
    outD = d;
    outT = Math.round(t);
    outP = t / d;
  } else {
    if (p === 0 || t === 0) {
      return { valid: false, distanceKm: 0, totalSeconds: 0, paceSecondsPerKm: 0, speedKmh: 0, formattedTime: '00:00', formattedPace: '0:00', splits: [] };
    }
    outP = p;
    outT = Math.round(t);
    outD = Math.round((t / p) * 100) / 100;
  }

  const speedKmh = outP > 0 ? Math.round((3600 / outP) * 100) / 100 : 0;

  return {
    valid: true,
    distanceKm: outD,
    totalSeconds: outT,
    paceSecondsPerKm: outP,
    speedKmh,
    formattedTime: formatDuration(outT),
    formattedPace: formatPace(outP),
    splits: makeSplits(outP),
  };
}
