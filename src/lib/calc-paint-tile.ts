export type MaterialMode = 'paint' | 'wallpaper' | 'tile';

export interface PaintTileBaseInput {
  grossAreaSqm: number; // 總面積 (m²)
  deductAreaSqm: number; // 扣除門窗面積 (m²)
  wastePercent: number; // 損耗率 (%)，預設 10
}

export interface PaintInput extends PaintTileBaseInput {
  coats: number; // 塗刷層數 (1 或 2)
  coverageSqmPerL: number; // 每公升可塗面積 (m²/L)
}

export interface WallpaperInput extends PaintTileBaseInput {
  rollWidthM: number; // 每卷闊度 (m)，常見 0.53
  rollLengthM: number; // 每卷長度 (m)，常見 10
}

export interface TileInput extends PaintTileBaseInput {
  tileLengthCm: number; // 每塊磚長度 (cm)
  tileWidthCm: number; // 每塊磚闊度 (cm)
  tilesPerBox: number; // 每盒塊數
}

export interface NetAreaResult {
  grossSqm: number;
  deductSqm: number;
  netSqm: number;
  withWasteSqm: number;
}

export function calcNetArea(input: PaintTileBaseInput): NetAreaResult {
  const gross = Number.isFinite(input.grossAreaSqm) && input.grossAreaSqm > 0 ? input.grossAreaSqm : 0;
  const deduct = Number.isFinite(input.deductAreaSqm) && input.deductAreaSqm > 0 ? input.deductAreaSqm : 0;
  const waste = Number.isFinite(input.wastePercent) && input.wastePercent > 0 ? input.wastePercent : 0;

  const net = Math.max(0, gross - deduct);
  const withWaste = net * (1 + waste / 100);

  return {
    grossSqm: Math.round(gross * 100) / 100,
    deductSqm: Math.round(deduct * 100) / 100,
    netSqm: Math.round(net * 100) / 100,
    withWasteSqm: Math.round(withWaste * 100) / 100,
  };
}

export function calcPaint(input: PaintInput) {
  const area = calcNetArea(input);
  const coats = Number.isFinite(input.coats) && input.coats >= 1 ? Math.floor(input.coats) : 1;
  const coverage =
    Number.isFinite(input.coverageSqmPerL) && input.coverageSqmPerL > 0
      ? input.coverageSqmPerL
      : 10;

  const litersExact = area.withWasteSqm > 0 ? (area.withWasteSqm * coats) / coverage : 0;
  const litersRecommended = Math.ceil(litersExact * 10) / 10;
  const buckets5L = litersExact > 0 ? Math.ceil(litersExact / 5) : 0;

  return {
    ...area,
    coats,
    litersExact: Math.round(litersExact * 100) / 100,
    litersRecommended,
    buckets5L,
  };
}

export function calcWallpaper(input: WallpaperInput) {
  const area = calcNetArea(input);
  const w = Number.isFinite(input.rollWidthM) && input.rollWidthM > 0 ? input.rollWidthM : 0.53;
  const l = Number.isFinite(input.rollLengthM) && input.rollLengthM > 0 ? input.rollLengthM : 10;
  const rollAreaSqm = w * l;
  const rollsNeeded = area.withWasteSqm > 0 ? Math.ceil(area.withWasteSqm / rollAreaSqm) : 0;

  return {
    ...area,
    rollAreaSqm: Math.round(rollAreaSqm * 100) / 100,
    rollsNeeded,
  };
}

export function calcTile(input: TileInput) {
  const area = calcNetArea(input);
  const tl = Number.isFinite(input.tileLengthCm) && input.tileLengthCm > 0 ? input.tileLengthCm : 60;
  const tw = Number.isFinite(input.tileWidthCm) && input.tileWidthCm > 0 ? input.tileWidthCm : 60;
  const perBox =
    Number.isFinite(input.tilesPerBox) && input.tilesPerBox >= 1 ? Math.floor(input.tilesPerBox) : 4;

  const singleTileSqm = (tl / 100) * (tw / 100);
  const tilesNeeded = area.withWasteSqm > 0 ? Math.ceil(area.withWasteSqm / singleTileSqm) : 0;
  const boxesNeeded = tilesNeeded > 0 ? Math.ceil(tilesNeeded / perBox) : 0;

  return {
    ...area,
    singleTileSqm: Math.round(singleTileSqm * 10000) / 10000,
    tilesNeeded,
    boxesNeeded,
  };
}
