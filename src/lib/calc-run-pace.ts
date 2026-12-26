import { buildResultShareText } from './share';

export type PaceCalcMode = 'find-pace' | 'find-time';
export type SplitStrategy = 'even' | 'negative';
export type SplitIntervalKm = 1 | 5;

export const KM_PER_MILE = 1.609344;

export interface RacePreset {
  label: string;
  distanceKm: number;
}

export const RACE_PRESETS: readonly RacePreset[] = [
  { label: '5K', distanceKm: 5 },
  { label: '10K', distanceKm: 10 },
  { label: '半馬', distanceKm: 21.0975 },
  { label: '全馬', distanceKm: 42.195 },
] as const;

export interface RunPaceResult {
  valid: boolean;
  error?: string;
  distanceKm: number;
  totalSeconds: number;
  paceSecondsPerKm: number;
  speedKmh: number;
  speedMph: number;
  paceSecondsPerMile: number;
  formattedTime: string;
  formattedPace: string;
  formattedPacePerMile: string;
  splits: {
    label: string;
    distanceKm: number;
    formattedTime: string;
  }[];
}

export interface SplitRow {
  label: string;
  distanceKm: number;
  isCheckpoint: boolean;
  segmentSeconds: number;
  cumulativeSeconds: number;
  segmentPaceSecPerKm: number;
  formattedSegmentPace: string;
  formattedCumulativeTime: string;
}

export interface NormalizePaceResult {
  minutes: number;
  seconds: number;
  carried: boolean;
}

function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * f) / f;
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

export function splitSecondsToHMS(totalSeconds: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const safe = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  return {
    hours: Math.floor(safe / 3600),
    minutes: Math.floor((safe % 3600) / 60),
    seconds: safe % 60,
  };
}

export function splitPaceSecondsToMS(paceSeconds: number): {
  minutes: number;
  seconds: number;
} {
  const safe = Math.max(0, Math.round(Number.isFinite(paceSeconds) ? paceSeconds : 0));
  return {
    minutes: Math.floor(safe / 60),
    seconds: safe % 60,
  };
}

export function normalizePaceInputs(minutes: number, seconds: number): NormalizePaceResult {
  const m = Number.isFinite(minutes) ? minutes : 0;
  const s = Number.isFinite(seconds) ? seconds : 0;
  if (s >= 60 && m >= 0) {
    const extraMin = Math.floor(s / 60);
    const remSec = roundTo(s - extraMin * 60, 2);
    return {
      minutes: Math.floor(m) + extraMin,
      seconds: remSec,
      carried: true,
    };
  }
  return {
    minutes: m,
    seconds: s,
    carried: false,
  };
}

export function toTotalSeconds(hours: number, minutes: number, seconds: number): number {
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds) ||
    hours < 0 ||
    minutes < 0 ||
    seconds < 0
  ) {
    return Number.NaN;
  }
  return Math.round(hours * 3600 + minutes * 60 + seconds);
}

function makeInvalidResult(error: string, distanceKm = 0): RunPaceResult {
  return {
    valid: false,
    error,
    distanceKm,
    totalSeconds: 0,
    paceSecondsPerKm: 0,
    speedKmh: 0,
    speedMph: 0,
    paceSecondsPerMile: 0,
    formattedTime: '—',
    formattedPace: '—',
    formattedPacePerMile: '—',
    splits: [],
  };
}

function buildValidResult(dist: number, secs: number, paceSecPerKm: number): RunPaceResult {
  const speedKmh = roundTo(3600 / paceSecPerKm, 2);
  const paceSecondsPerMile = paceSecPerKm * KM_PER_MILE;
  const speedMph = roundTo(speedKmh / KM_PER_MILE, 2);

  return {
    valid: true,
    distanceKm: dist,
    totalSeconds: Math.round(secs),
    paceSecondsPerKm: paceSecPerKm,
    speedKmh,
    speedMph,
    paceSecondsPerMile,
    formattedTime: formatDuration(secs),
    formattedPace: formatPace(paceSecPerKm),
    formattedPacePerMile: formatPace(paceSecondsPerMile),
    splits: RACE_PRESETS.map((preset) => ({
      label: preset.label,
      distanceKm: preset.distanceKm,
      formattedTime: formatDuration(paceSecPerKm * preset.distanceKm),
    })),
  };
}

/**
 * 已知距離+目標時間 → 計算配速、時速與常見賽程預計
 */
export function calcPaceFromTime(distanceKm: number, totalSeconds: number): RunPaceResult {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return makeInvalidResult('距離必須大於0 km');
  }
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return makeInvalidResult('時間必須大於0秒', distanceKm);
  }
  const paceSecondsPerKm = totalSeconds / distanceKm;
  return buildValidResult(distanceKm, totalSeconds, paceSecondsPerKm);
}

/**
 * 已知距離+目標配速(秒/公里) → 計算完賽時間與時速
 */
export function calcTimeFromPace(distanceKm: number, paceSecondsPerKm: number): RunPaceResult {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return makeInvalidResult('距離必須大於0 km');
  }
  if (!Number.isFinite(paceSecondsPerKm) || paceSecondsPerKm <= 0) {
    return makeInvalidResult('配速必須大於0秒', distanceKm);
  }
  const totalSeconds = Math.round(distanceKm * paceSecondsPerKm);
  return buildValidResult(distanceKm, totalSeconds, paceSecondsPerKm);
}

/**
 * 分段表：支援每1km/每5km累計時間、均速及負分段(後半程快少少)
 * 半馬(>=21km)及全馬(>=42km)自動加入精確「半程」檢查點
 */
export function buildSplitTable(opts: {
  distanceKm: number;
  totalSeconds: number;
  intervalKm: SplitIntervalKm;
  strategy: SplitStrategy;
  negativeSplitPct?: number; // e.g. 2 means second half is 2% faster
}): SplitRow[] {
  const { distanceKm, totalSeconds, intervalKm, strategy } = opts;
  if (
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0 ||
    !Number.isFinite(totalSeconds) ||
    totalSeconds <= 0
  ) {
    return [];
  }

  const pctRaw = Number.isFinite(opts.negativeSplitPct) ? (opts.negativeSplitPct as number) : 2;
  const pct = strategy === 'negative' ? Math.min(Math.max(pctRaw, 0), 20) : 0;
  const r = pct / 100;

  const half = distanceKm / 2;
  const pace1 = (2 * totalSeconds) / (distanceKm * (2 - r));
  const pace2 = pace1 * (1 - r);

  const timeAt = (d: number): number => {
    const first = Math.max(0, Math.min(d, half));
    const second = Math.max(0, d - half);
    return first * pace1 + second * pace2;
  };

  // Collect checkpoints in ascending order
  const points: { dist: number; label: string; isCheckpoint: boolean }[] = [];
  for (let d = intervalKm; d < distanceKm - 1e-6; d += intervalKm) {
    points.push({ dist: roundTo(d, 4), label: `${d} km`, isCheckpoint: false });
  }

  // Add halfway checkpoint for half marathon & full marathon (or any distance >= 20km)
  if (distanceKm >= 20) {
    const halfRounded = roundTo(half, 2);
    const exists = points.some((p) => Math.abs(p.dist - half) < 0.05);
    if (!exists) {
      points.push({
        dist: half,
        label: `半程 ${halfRounded}km`,
        isCheckpoint: true,
      });
    } else {
      const target = points.find((p) => Math.abs(p.dist - half) < 0.05);
      if (target) {
        target.label = `半程 ${halfRounded}km`;
        target.isCheckpoint = true;
      }
    }
  }

  // Final finish point
  const finishLabel =
    Math.abs(distanceKm - 21.0975) < 1e-4
      ? '終點(半馬21.10km)'
      : Math.abs(distanceKm - 42.195) < 1e-4
        ? '終點(全馬42.20km)'
        : `終點(${roundTo(distanceKm, 2)}km)`;
  points.push({ dist: distanceKm, label: finishLabel, isCheckpoint: true });

  points.sort((a, b) => a.dist - b.dist);

  const rows: SplitRow[] = [];
  let prevDist = 0;
  let prevCum = 0;

  for (const pt of points) {
    const segDist = pt.dist - prevDist;
    const cumTime = timeAt(pt.dist);
    const segTime = cumTime - prevCum;
    const segPace = segDist > 0 ? segTime / segDist : 0;

    rows.push({
      label: pt.label,
      distanceKm: pt.dist,
      isCheckpoint: pt.isCheckpoint,
      segmentSeconds: segTime,
      cumulativeSeconds: cumTime,
      segmentPaceSecPerKm: segPace,
      formattedSegmentPace: `${formatPace(segPace)} /km`,
      formattedCumulativeTime: formatDuration(cumTime),
    });

    prevDist = pt.dist;
    prevCum = cumTime;
  }

  return rows;
}

export function buildRunPaceCopyText(res: RunPaceResult, mode: PaceCalcMode): string {
  if (!res.valid) return '';
  const distStr = `${roundTo(res.distanceKm, 4)}km`;
  const lines: string[] = [];

  if (mode === 'find-pace') {
    lines.push(`距離：${distStr}`);
    lines.push(`完賽時間：${res.formattedTime}`);
    lines.push(`平均配速：${res.formattedPace} /km`);
  } else {
    lines.push(`距離：${distStr}`);
    lines.push(`目標配速：${res.formattedPace} /km`);
    lines.push(`預計完賽時間：${res.formattedTime}`);
  }

  lines.push(`平均時速：${res.speedKmh.toFixed(2)} km/h(${res.formattedPacePerMile} /mi · ${res.speedMph.toFixed(2)} mph)`);

  if (res.splits.length === 4) {
    lines.push(
      `同配速預計：5K ${res.splits[0].formattedTime} / 10K ${res.splits[1].formattedTime} / 半馬 ${res.splits[2].formattedTime} / 全馬 ${res.splits[3].formattedTime}`
    );
  }

  return lines.join('\n');
}

export function buildRunPaceShareText(res: RunPaceResult, mode: PaceCalcMode): string {
  const copyText = buildRunPaceCopyText(res, mode);
  if (!copyText) return '';
  return buildResultShareText({
    icon: '🏃',
    title: '跑步配速與完賽時間換算',
    resultText: copyText,
    cta: '你都計吓目標配速同完賽時間：',
    slug: 'run-pace',
    url: '/tools/run-pace/',
  });
}
