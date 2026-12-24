export type WeightInputUnit = 'kg' | 'lb';

export interface VolumetricInput {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  actualWeight: number;
  actualUnit: WeightInputUnit;
  divisor: number; // 6000（常見集運）/ 5000（國際快遞）/ 自訂
}

export type ChargeBasis = 'volumetric' | 'actual' | 'equal';

export interface VolumetricResult {
  valid: boolean;
  volumeCm3: number;
  volumetricKg: number;
  volumetricLb: number;
  actualKg: number;
  actualLb: number;
  chargeableKg: number;
  chargeableLb: number;
  basis: ChargeBasis;
}

const LB_PER_KG = 2.20462262;

function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

function sanitizeNonNeg(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return val;
}

export function calcVolumetricWeight(input: VolumetricInput): VolumetricResult {
  const l = sanitizeNonNeg(input.lengthCm);
  const w = sanitizeNonNeg(input.widthCm);
  const h = sanitizeNonNeg(input.heightCm);
  const rawWeight = sanitizeNonNeg(input.actualWeight);
  const divisor = sanitizeNonNeg(input.divisor) || 6000;

  if (l === 0 && w === 0 && h === 0 && rawWeight === 0) {
    return {
      valid: false,
      volumeCm3: 0,
      volumetricKg: 0,
      volumetricLb: 0,
      actualKg: 0,
      actualLb: 0,
      chargeableKg: 0,
      chargeableLb: 0,
      basis: 'equal',
    };
  }

  const volumeCm3 = l * w * h;
  const volKgRaw = volumeCm3 / divisor;
  const actKgRaw = input.actualUnit === 'lb' ? rawWeight / LB_PER_KG : rawWeight;

  const volumetricKg = roundTo(volKgRaw, 2);
  const volumetricLb = roundTo(volKgRaw * LB_PER_KG, 2);
  const actualKg = roundTo(actKgRaw, 2);
  const actualLb = roundTo(actKgRaw * LB_PER_KG, 2);

  let basis: ChargeBasis = 'equal';
  let chargeableKgRaw = actKgRaw;

  if (volKgRaw > actKgRaw + 1e-6) {
    basis = 'volumetric';
    chargeableKgRaw = volKgRaw;
  } else if (actKgRaw > volKgRaw + 1e-6) {
    basis = 'actual';
    chargeableKgRaw = actKgRaw;
  }

  return {
    valid: true,
    volumeCm3: roundTo(volumeCm3, 0),
    volumetricKg,
    volumetricLb,
    actualKg,
    actualLb,
    chargeableKg: roundTo(chargeableKgRaw, 2),
    chargeableLb: roundTo(chargeableKgRaw * LB_PER_KG, 2),
    basis,
  };
}
