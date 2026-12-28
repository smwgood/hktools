export type HumidityLevel = 'normal' | 'humid' | 'very_humid';

export interface DehumidifierInput {
  areaSqft: number | null;
  ceilingFt: number | null;
  humidity: HumidityLevel;
  laundryDry?: boolean;
}

export interface DehumidifierResult {
  valid: boolean;
  error?: string;
  areaSqft: number;
  ceilingFt: number;
  humidity: HumidityLevel;
  baseRate: number;
  ceilingFactor: number;
  rawLitersPerDay: number;
  suggestedMinL: number;
  suggestedMaxL: number;
  tankLabel: string;
  tankNote: string;
  laundryBonusL: number;
  volumeCuFt: number;
}

export const HUMIDITY_META: Record<HumidityLevel, { label: string; rate: number; desc: string }> = {
  normal: { label: '一般', rate: 0.08, desc: '日常保持乾爽' },
  humid: { label: '潮濕', rate: 0.11, desc: '春夏季或近海/低層' },
  very_humid: { label: '極潮濕(回南天)', rate: 0.14, desc: '牆身地磚容易出水' },
};

export const DEHUMIDIFIER_PRESETS = {
  studio: { label: '劏房/細單位(150呎)', areaSqft: 150, ceilingFt: 8.5, humidity: 'humid' as HumidityLevel },
  bedroom: { label: '睡房(100呎)', areaSqft: 100, ceilingFt: 8.5, humidity: 'humid' as HumidityLevel },
  living: { label: '客廳(220呎)', areaSqft: 220, ceilingFt: 9, humidity: 'very_humid' as HumidityLevel },
} as const;

export const BASE_CEILING_FT = 8.5;

function invalidResult(error: string): DehumidifierResult {
  return {
    valid: false,
    error,
    areaSqft: 0,
    ceilingFt: 0,
    humidity: 'humid',
    baseRate: 0,
    ceilingFactor: 1,
    rawLitersPerDay: 0,
    suggestedMinL: 0,
    suggestedMaxL: 0,
    tankLabel: '—',
    tankNote: '',
    laundryBonusL: 0,
    volumeCuFt: 0,
  };
}

export function calcDehumidifierSize(input: DehumidifierInput): DehumidifierResult {
  const area = input.areaSqft;
  const ceiling = input.ceilingFt;

  if (area === null || !Number.isFinite(area) || area <= 0) {
    return invalidResult('請輸入大於0嘅房間實用面積(平方呎)。');
  }
  if (ceiling === null || !Number.isFinite(ceiling) || ceiling <= 0 || ceiling > 25) {
    return invalidResult('請輸入合理嘅樓底高度(0至25呎)。');
  }

  const meta = HUMIDITY_META[input.humidity] ?? HUMIDITY_META.humid;
  const baseRate = meta.rate;
  const ceilingFactor = Math.round((ceiling / BASE_CEILING_FT) * 100) / 100;
  const laundryBonusL = input.laundryDry ? 3 : 0;

  const rawCore = area * baseRate * ceilingFactor;
  const rawLitersPerDay = Math.round((rawCore + laundryBonusL) * 10) / 10;

  // Round to practical HK range (nearest 2L band)
  const suggestedMinL = Math.max(8, Math.floor(rawLitersPerDay / 2) * 2);
  const suggestedMaxL = Math.max(suggestedMinL + 2, Math.ceil((rawLitersPerDay + 2) / 2) * 2);

  let tankLabel = '約2至3L';
  let tankNote = '適合細房日常用，潮濕日子可能一日倒1至2次水。';
  if (suggestedMaxL >= 26) {
    tankLabel = '約4.5至6L';
    tankNote = '回南天抽得多水，大水箱可以減少半夜倒水次數。';
  } else if (suggestedMaxL >= 18) {
    tankLabel = '約3至4.5L';
    tankNote = '平衡體積同倒水頻率，適合劏房/客廳長時間開。';
  }

  const volumeCuFt = Math.round(area * ceiling);

  return {
    valid: true,
    areaSqft: area,
    ceilingFt: ceiling,
    humidity: input.humidity,
    baseRate,
    ceilingFactor,
    rawLitersPerDay,
    suggestedMinL,
    suggestedMaxL,
    tankLabel,
    tankNote,
    laundryBonusL,
    volumeCuFt,
  };
}
