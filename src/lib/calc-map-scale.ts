export type MapUnit = 'mm' | 'cm';
export type RealUnit = 'cm' | 'm' | 'km';

const MAP_TO_CM: Record<MapUnit, number> = {
  mm: 0.1,
  cm: 1,
};

const REAL_TO_CM: Record<RealUnit, number> = {
  cm: 1,
  m: 100,
  km: 100000,
};

export interface RealDistanceResult {
  valid: boolean;
  realCm: number;
  realM: number;
  realKm: number;
}

export function calcRealDistance(
  scaleDenominator: number,
  mapLength: number,
  mapUnit: MapUnit
): RealDistanceResult {
  if (!Number.isFinite(scaleDenominator) || !Number.isFinite(mapLength) || scaleDenominator <= 0 || mapLength < 0) {
    return { valid: false, realCm: 0, realM: 0, realKm: 0 };
  }
  const mapCm = mapLength * MAP_TO_CM[mapUnit];
  const realCm = Math.round(mapCm * scaleDenominator * 1000) / 1000;
  const realM = Math.round((realCm / 100) * 1000) / 1000;
  const realKm = Math.round((realCm / 100000) * 100000) / 100000;
  return { valid: true, realCm, realM, realKm };
}

export interface ReverseScaleResult {
  valid: boolean;
  denominator: number;
  ratioText: string;
}

export function calcScaleDenominator(
  mapLength: number,
  mapUnit: MapUnit,
  realLength: number,
  realUnit: RealUnit
): ReverseScaleResult {
  if (!Number.isFinite(mapLength) || !Number.isFinite(realLength) || mapLength <= 0 || realLength <= 0) {
    return { valid: false, denominator: 0, ratioText: '—' };
  }
  const mapCm = mapLength * MAP_TO_CM[mapUnit];
  const realCm = realLength * REAL_TO_CM[realUnit];
  const denominator = Math.round((realCm / mapCm) * 100) / 100;
  const formatted = Number.isInteger(denominator) ? String(denominator) : denominator.toFixed(2);
  return {
    valid: true,
    denominator,
    ratioText: `1:${formatted}`,
  };
}
