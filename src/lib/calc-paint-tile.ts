import { formatHkdAmount } from './currency';

export type MaterialMode = 'paint' | 'wallpaper' | 'tile';
export type AreaUnit = 'sqm' | 'sqft';
export type SurfaceType = 'wall' | 'ceiling' | 'floor';
export type TilePattern = 'straight' | 'diagonal' | 'herringbone';
export type PaintType = 'topcoat' | 'primer';

export const SQFT_PER_SQM = 10.7639104;
export const FT_PER_M = Math.sqrt(SQFT_PER_SQM);

export interface PaintTileBaseInput {
  grossAreaSqm: number; // 總面積 (m²)
  deductAreaSqm: number; // 扣除門窗面積 (m²)
  wastePercent: number; // 損耗率 (%)，預設 10
}

export interface RoomSizeInput {
  lengthM: number;
  widthM: number;
  heightM: number;
  doorCount: number;
  doorAreaSqm: number; // per door (default ~1.6 m² ≈ 0.8×2.0)
  windowCount: number;
  windowAreaSqm: number; // per window (default ~1.4 m²)
  doorWidthM?: number; // per door for baseboard deduction (default 0.8)
}

export interface RoomSizeResult {
  valid: boolean;
  wallGrossSqm: number;
  ceilingSqm: number;
  floorSqm: number;
  perimeterM: number;
  baseboardM: number;
  deductTotalSqm: number;
}

export interface RoomPreset {
  id: string;
  label: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  doorCount: number;
  windowCount: number;
}

export const ROOM_PRESETS: RoomPreset[] = [
  { id: 'living', label: '細單位客廳', lengthM: 4.5, widthM: 3.0, heightM: 2.6, doorCount: 1, windowCount: 1 },
  { id: 'bedroom', label: '睡房', lengthM: 3.0, widthM: 2.4, heightM: 2.6, doorCount: 1, windowCount: 1 },
  { id: 'kitchen', label: '廚房', lengthM: 2.4, widthM: 1.8, heightM: 2.5, doorCount: 1, windowCount: 1 },
  { id: 'bathroom', label: '浴室', lengthM: 2.0, widthM: 1.5, heightM: 2.4, doorCount: 1, windowCount: 1 },
];

export interface TilePreset {
  id: string;
  label: string;
  lengthCm: number;
  widthCm: number;
  defaultPerBox: number;
}

export const TILE_PRESETS: TilePreset[] = [
  { id: '30x30', label: '30×30cm', lengthCm: 30, widthCm: 30, defaultPerBox: 11 },
  { id: '30x60', label: '30×60cm', lengthCm: 30, widthCm: 60, defaultPerBox: 6 },
  { id: '60x60', label: '60×60cm', lengthCm: 60, widthCm: 60, defaultPerBox: 4 },
  { id: '60x120', label: '60×120cm', lengthCm: 60, widthCm: 120, defaultPerBox: 2 },
  { id: 'wood20x120', label: '木紋磚20×120', lengthCm: 20, widthCm: 120, defaultPerBox: 5 },
];

export const TILE_PATTERN_WASTE: Record<TilePattern, { label: string; waste: number; tip: string }> = {
  straight: { label: '直鋪', waste: 10, tip: '一般建議損耗5%–10%' },
  diagonal: { label: '斜鋪(45°)', waste: 15, tip: '斜角切割較多，建議15%損耗' },
  herringbone: { label: '人字鋪', waste: 18, tip: '兩側斜切耗損高，建議15%–20%損耗' },
};

export interface CanComboItem {
  sizeL: number;
  count: number;
}

export interface CanComboResult {
  items: CanComboItem[];
  totalLiters: number;
  leftoverLiters: number;
  totalCans: number;
  label: string;
}

export interface PaintInput extends PaintTileBaseInput {
  coats: number;
  coverageSqmPerL: number;
  canSizeL?: number; // 0 = auto best combo
}

export interface WallpaperInput extends PaintTileBaseInput {
  rollWidthM: number;
  rollLengthM: number;
  wallHeightM?: number;
  wallWidthM?: number; // optional total horizontal width; derived from netSqm / wallHeightM if omitted
  repeatCm?: number;
  matchPattern?: boolean;
}

export interface TileInput extends PaintTileBaseInput {
  tileLengthCm: number;
  tileWidthCm: number;
  tilesPerBox: number;
  groutMm?: number;
  pattern?: TilePattern;
}

export interface NetAreaResult {
  valid: boolean;
  error?: string;
  grossSqm: number;
  deductSqm: number;
  netSqm: number;
  withWasteSqm: number;
}

export function convertArea(val: number, from: AreaUnit, to: AreaUnit): number {
  if (!Number.isFinite(val) || from === to) return val;
  return from === 'sqm' ? val * SQFT_PER_SQM : val / SQFT_PER_SQM;
}

export function convertLength(val: number, from: 'm' | 'ft', to: 'm' | 'ft'): number {
  if (!Number.isFinite(val) || from === to) return val;
  return from === 'm' ? val * FT_PER_M : val / FT_PER_M;
}

export function formatDualArea(sqm: number): string {
  const s = Math.round(sqm * 100) / 100;
  const f = Math.round(sqm * SQFT_PER_SQM * 10) / 10;
  return `${s}m²(${f}平方呎)`;
}

export function calcRoomDimensions(input: RoomSizeInput): RoomSizeResult {
  const l = Number.isFinite(input.lengthM) && input.lengthM > 0 ? input.lengthM : 0;
  const w = Number.isFinite(input.widthM) && input.widthM > 0 ? input.widthM : 0;
  const h = Number.isFinite(input.heightM) && input.heightM > 0 ? input.heightM : 0;
  if (l <= 0 || w <= 0 || h <= 0) {
    return {
      valid: false,
      wallGrossSqm: 0,
      ceilingSqm: 0,
      floorSqm: 0,
      perimeterM: 0,
      baseboardM: 0,
      deductTotalSqm: 0,
    };
  }
  const perimeterM = 2 * (l + w);
  const wallGrossSqm = perimeterM * h;
  const floorSqm = l * w;
  const ceilingSqm = l * w;
  const dCnt = Math.max(0, Math.floor(Number(input.doorCount) || 0));
  const wCnt = Math.max(0, Math.floor(Number(input.windowCount) || 0));
  const dArea = Math.max(0, Number(input.doorAreaSqm) || 0);
  const wArea = Math.max(0, Number(input.windowAreaSqm) || 0);
  const dWidth = Math.max(0, Number(input.doorWidthM ?? 0.8) || 0.8);
  const deductTotalSqm = dCnt * dArea + wCnt * wArea;
  const baseboardM = Math.max(0, perimeterM - dCnt * dWidth);

  return {
    valid: true,
    wallGrossSqm: Math.round(wallGrossSqm * 100) / 100,
    ceilingSqm: Math.round(ceilingSqm * 100) / 100,
    floorSqm: Math.round(floorSqm * 100) / 100,
    perimeterM: Math.round(perimeterM * 100) / 100,
    baseboardM: Math.round(baseboardM * 100) / 100,
    deductTotalSqm: Math.round(deductTotalSqm * 100) / 100,
  };
}

export function calcNetArea(input: PaintTileBaseInput): NetAreaResult {
  const gross = Number.isFinite(input.grossAreaSqm) && input.grossAreaSqm > 0 ? input.grossAreaSqm : 0;
  const deduct = Number.isFinite(input.deductAreaSqm) && input.deductAreaSqm > 0 ? input.deductAreaSqm : 0;
  const waste = Number.isFinite(input.wastePercent) && input.wastePercent > 0 ? input.wastePercent : 0;

  if (gross <= 0) {
    return {
      valid: false,
      error: '請輸入大於0嘅施工面積',
      grossSqm: 0,
      deductSqm: Math.round(deduct * 100) / 100,
      netSqm: 0,
      withWasteSqm: 0,
    };
  }

  if (deduct > gross) {
    return {
      valid: false,
      error: '扣除門窗面積大過總面積，請檢查尺寸',
      grossSqm: Math.round(gross * 100) / 100,
      deductSqm: Math.round(deduct * 100) / 100,
      netSqm: 0,
      withWasteSqm: 0,
    };
  }

  const net = gross - deduct;
  if (net <= 0) {
    return {
      valid: false,
      error: '扣除後淨面積為0，請調整面積或門窗扣除',
      grossSqm: Math.round(gross * 100) / 100,
      deductSqm: Math.round(deduct * 100) / 100,
      netSqm: 0,
      withWasteSqm: 0,
    };
  }

  const withWaste = net * (1 + waste / 100);
  return {
    valid: true,
    grossSqm: Math.round(gross * 100) / 100,
    deductSqm: Math.round(deduct * 100) / 100,
    netSqm: Math.round(net * 100) / 100,
    withWasteSqm: Math.round(withWaste * 100) / 100,
  };
}

/**
 * 搵出最少剩餘(最少浪費)油漆罐裝組合，支援 1L / 2.5L / 5L / 15L
 */
export function calcBestCanCombo(requiredLiters: number, sizes: number[] = [15, 5, 2.5, 1]): CanComboResult {
  if (!Number.isFinite(requiredLiters) || requiredLiters <= 0) {
    return { items: [], totalLiters: 0, leftoverLiters: 0, totalCans: 0, label: '—' };
  }
  const sorted = [...sizes].filter((s) => s > 0).sort((a, b) => b - a);
  if (sorted.length === 0) {
    return { items: [], totalLiters: 0, leftoverLiters: 0, totalCans: 0, label: '—' };
  }

  // Work in 0.5L integer units for exact DP up to reasonable size
  const scale = 10;
  const target = Math.ceil(requiredLiters * scale - 1e-9);
  const unitSizes = sorted.map((s) => Math.round(s * scale));
  const maxOvershoot = unitSizes[0];
  const limit = target + maxOvershoot;

  const dp = new Int32Array(limit + 1).fill(1e9);
  const prev = new Int32Array(limit + 1).fill(-1);
  const pick = new Int32Array(limit + 1).fill(-1);
  dp[0] = 0;

  for (let i = 1; i <= limit; i++) {
    for (let j = 0; j < unitSizes.length; j++) {
      const sz = unitSizes[j];
      if (i - sz >= 0 && dp[i - sz] + 1 < dp[i]) {
        dp[i] = dp[i - sz] + 1;
        prev[i] = i - sz;
        pick[i] = j;
      }
    }
  }

  let bestSum = -1;
  for (let i = target; i <= limit; i++) {
    if (dp[i] < 1e9) {
      bestSum = i;
      break;
    }
  }

  if (bestSum === -1) {
    const biggest = sorted[0];
    const cnt = Math.ceil(requiredLiters / biggest);
    const total = Math.round(cnt * biggest * 100) / 100;
    const left = Math.round((total - requiredLiters) * 100) / 100;
    return {
      items: [{ sizeL: biggest, count: cnt }],
      totalLiters: total,
      leftoverLiters: left,
      totalCans: cnt,
      label: `${cnt}桶${biggest}L(剩${left}L)`,
    };
  }

  const counts = new Map<number, number>();
  let cur = bestSum;
  while (cur > 0) {
    const sz = sorted[pick[cur]];
    counts.set(sz, (counts.get(sz) ?? 0) + 1);
    cur = prev[cur];
  }

  const items = sorted
    .filter((sz) => (counts.get(sz) ?? 0) > 0)
    .map((sz) => ({ sizeL: sz, count: counts.get(sz)! }));

  const totalLiters = Math.round((bestSum / scale) * 100) / 100;
  const leftoverLiters = Math.round(Math.max(0, totalLiters - requiredLiters) * 100) / 100;
  const totalCans = items.reduce((acc, it) => acc + it.count, 0);
  const label = `${items.map((it) => `${it.count}×${it.sizeL}L`).join('+')}(合共${totalLiters}L，剩${leftoverLiters}L)`;

  return { items, totalLiters, leftoverLiters, totalCans, label };
}

export function calcPaint(input: PaintInput) {
  const area = calcNetArea(input);
  const coats = Number.isFinite(input.coats) && input.coats >= 1 ? Math.floor(input.coats) : 1;
  const coverage =
    Number.isFinite(input.coverageSqmPerL) && input.coverageSqmPerL > 0
      ? input.coverageSqmPerL
      : 11;

  const litersExact = area.valid ? (area.withWasteSqm * coats) / coverage : 0;
  const litersRecommended = Math.ceil(litersExact * 10) / 10;
  const buckets5L = litersExact > 0 ? Math.ceil(litersExact / 5) : 0;
  const canCombo = area.valid
    ? input.canSizeL && input.canSizeL > 0
      ? calcBestCanCombo(litersExact, [input.canSizeL])
      : calcBestCanCombo(litersExact, [15, 5, 2.5, 1])
    : { items: [], totalLiters: 0, leftoverLiters: 0, totalCans: 0, label: '—' };

  return {
    ...area,
    coats,
    coverage,
    litersExact: Math.round(litersExact * 100) / 100,
    litersRecommended,
    buckets5L,
    canCombo,
  };
}

export function calcWallpaper(input: WallpaperInput) {
  const area = calcNetArea(input);
  const w = Number.isFinite(input.rollWidthM) && input.rollWidthM > 0 ? input.rollWidthM : 0.53;
  const l = Number.isFinite(input.rollLengthM) && input.rollLengthM > 0 ? input.rollLengthM : 10;
  const wallH = Number.isFinite(input.wallHeightM) && (input.wallHeightM ?? 0) > 0 ? Number(input.wallHeightM) : 2.6;
  const repeatM = input.matchPattern && Number.isFinite(input.repeatCm) && (input.repeatCm ?? 0) > 0
    ? Number(input.repeatCm) / 100
    : 0;

  const rollAreaSqm = w * l;
  const areaMethodRolls = area.valid ? Math.ceil(area.withWasteSqm / rollAreaSqm) : 0;

  // Strip method (幅數計法)
  const effectiveWallWidthM = input.wallWidthM && input.wallWidthM > 0
    ? input.wallWidthM
    : area.valid ? area.withWasteSqm / wallH : 0;
  const stripHeightM = wallH + repeatM;
  const stripsPerRoll = l >= stripHeightM ? Math.floor(l / stripHeightM) : 0;
  const stripsNeeded = effectiveWallWidthM > 0 ? Math.ceil(effectiveWallWidthM / w) : 0;
  const stripMethodRolls = stripsPerRoll > 0 && stripsNeeded > 0
    ? Math.ceil(stripsNeeded / stripsPerRoll)
    : areaMethodRolls;

  return {
    ...area,
    rollAreaSqm: Math.round(rollAreaSqm * 100) / 100,
    rollsNeeded: area.valid ? stripMethodRolls : 0,
    areaMethodRolls,
    stripsNeeded,
    stripsPerRoll,
    stripHeightM: Math.round(stripHeightM * 100) / 100,
  };
}

export function calcTile(input: TileInput) {
  const area = calcNetArea(input);
  const tl = Number.isFinite(input.tileLengthCm) && input.tileLengthCm > 0 ? input.tileLengthCm : 60;
  const tw = Number.isFinite(input.tileWidthCm) && input.tileWidthCm > 0 ? input.tileWidthCm : 60;
  const perBox =
    Number.isFinite(input.tilesPerBox) && input.tilesPerBox >= 1 ? Math.floor(input.tilesPerBox) : 4;
  const groutCm = Number.isFinite(input.groutMm) && (input.groutMm ?? 0) > 0 ? Number(input.groutMm) / 10 : 0;

  const singleTileSqm = (tl / 100) * (tw / 100);
  const effectiveTileSqm = ((tl + groutCm) / 100) * ((tw + groutCm) / 100);
  const tilesNeeded = area.valid ? Math.ceil(area.withWasteSqm / effectiveTileSqm) : 0;
  const boxesNeeded = tilesNeeded > 0 ? Math.ceil(tilesNeeded / perBox) : 0;

  return {
    ...area,
    singleTileSqm: Math.round(singleTileSqm * 10000) / 10000,
    tilesNeeded,
    boxesNeeded,
    perBox,
  };
}

export function buildShoppingList(params: {
  mode: MaterialMode;
  surfaceLabel: string;
  netSqm: number;
  withWasteSqm: number;
  summaryLine: string;
  unitPrice?: number;
  qty?: number;
  unitLabel?: string;
  extraNotes?: string[];
}): string {
  const lines = [
    `【裝修購物清單｜${params.mode === 'paint' ? '油漆' : params.mode === 'wallpaper' ? '牆紙' : '地磚'}】`,
    `施工範圍：${params.surfaceLabel}`,
    `淨面積：${formatDualArea(params.netSqm)}｜含損耗：${formatDualArea(params.withWasteSqm)}`,
    `建議購買：${params.summaryLine}`,
  ];
  if (params.unitPrice && params.unitPrice > 0 && params.qty && params.qty > 0) {
    const total = Math.round(params.unitPrice * params.qty);
    lines.push(`預算參考：${formatHkdAmount(params.unitPrice)}/${params.unitLabel || '件'}×${params.qty}≈${formatHkdAmount(total)}`);
  }
  if (params.extraNotes?.length) {
    lines.push(...params.extraNotes);
  }
  lines.push('提醒：落單及收貨時請核對同一批次色號，並視乎現場情況預留後備。');
  return lines.join('\n');
}
