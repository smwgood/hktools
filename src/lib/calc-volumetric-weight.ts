import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type WeightInputUnit = 'kg' | 'lb';
export type LengthInputUnit = 'cm' | 'in';
export type ChargeRoundingMode = 'none' | '0.5' | '1';
export type ChargeBasis = 'volumetric' | 'actual' | 'equal';
export type FeeCalcMode = 'flat' | 'tiered';

export const LB_PER_KG = 2.20462262;
export const CM_PER_INCH = 2.54;
export const DEFAULT_DIVISOR = 6000;

export function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * f) / f;
}

export function convertWeight(
  value: number,
  from: WeightInputUnit,
  to: WeightInputUnit
): number {
  if (!Number.isFinite(value) || from === to) return value;
  return from === 'kg' ? value * LB_PER_KG : value / LB_PER_KG;
}

export function convertLength(
  value: number,
  from: LengthInputUnit,
  to: LengthInputUnit
): number {
  if (!Number.isFinite(value) || from === to) return value;
  return from === 'in' ? value * CM_PER_INCH : value / CM_PER_INCH;
}

export function formatInputNumber(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '';
  return String(roundTo(val, decimals));
}

export function applyChargeRounding(weightKg: number, mode: ChargeRoundingMode): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return 0;
  // Avoid floating-point overshoot like 6.0000000001 rounding up to 6.5/7
  const eps = 1e-9;
  if (mode === '0.5') {
    return Math.ceil((weightKg - eps) * 2) / 2;
  }
  if (mode === '1') {
    return Math.ceil(weightKg - eps);
  }
  return roundTo(weightKg, 2);
}

export interface ParcelInput {
  id?: string;
  label?: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  actualWeightKg: number;
}

export interface ParcelErrors {
  length?: string;
  width?: string;
  height?: string;
  weight?: string;
}

export interface ParcelCalcResult {
  id: string;
  label: string;
  valid: boolean;
  errors: ParcelErrors;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumeCm3: number;
  volumetricKgRaw: number;
  volumetricKg: number;
  volumetricLb: number;
  actualKgRaw: number;
  actualKg: number;
  actualLb: number;
  chargeableBeforeRoundKgRaw: number;
  chargeableBeforeRoundKg: number;
  chargeableKg: number;
  chargeableLb: number;
  basis: ChargeBasis;
}

export interface VolumetricInput {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  actualWeight: number;
  actualUnit: WeightInputUnit;
  divisor: number;
  rounding?: ChargeRoundingMode;
}

export interface VolumetricResult {
  valid: boolean;
  divisorError?: string;
  errors: ParcelErrors;
  volumeCm3: number;
  volumetricKg: number;
  volumetricLb: number;
  actualKg: number;
  actualLb: number;
  chargeableBeforeRoundKg: number;
  chargeableKg: number;
  chargeableLb: number;
  rounding: ChargeRoundingMode;
  basis: ChargeBasis;
}

export function validateDivisor(divisor: number): string | undefined {
  if (!Number.isFinite(divisor) || divisor <= 0) {
    return '自訂除數必須大於0';
  }
  return undefined;
}

export function validateParcel(parcel: ParcelInput): ParcelErrors {
  const errors: ParcelErrors = {};
  if (!Number.isFinite(parcel.lengthCm) || parcel.lengthCm <= 0) {
    errors.length = '長度必須大於0';
  }
  if (!Number.isFinite(parcel.widthCm) || parcel.widthCm <= 0) {
    errors.width = '闊度必須大於0';
  }
  if (!Number.isFinite(parcel.heightCm) || parcel.heightCm <= 0) {
    errors.height = '高度必須大於0';
  }
  if (!Number.isFinite(parcel.actualWeightKg) || parcel.actualWeightKg < 0) {
    errors.weight = '實重唔可以係負數或空白';
  }
  return errors;
}

export function calcParcel(
  parcel: ParcelInput,
  divisor: number,
  rounding: ChargeRoundingMode,
  index: number
): ParcelCalcResult {
  const id = parcel.id ?? `parcel-${index + 1}`;
  const label = parcel.label ?? `包裹${index + 1}`;
  const errors = validateParcel(parcel);
  const hasDivisorError = Boolean(validateDivisor(divisor));
  const hasError = hasDivisorError || Object.keys(errors).length > 0;

  if (hasError) {
    return {
      id,
      label,
      valid: false,
      errors,
      lengthCm: Number.isFinite(parcel.lengthCm) ? parcel.lengthCm : 0,
      widthCm: Number.isFinite(parcel.widthCm) ? parcel.widthCm : 0,
      heightCm: Number.isFinite(parcel.heightCm) ? parcel.heightCm : 0,
      volumeCm3: 0,
      volumetricKgRaw: 0,
      volumetricKg: 0,
      volumetricLb: 0,
      actualKgRaw: 0,
      actualKg: 0,
      actualLb: 0,
      chargeableBeforeRoundKgRaw: 0,
      chargeableBeforeRoundKg: 0,
      chargeableKg: 0,
      chargeableLb: 0,
      basis: 'equal',
    };
  }

  const volumeCm3Raw = parcel.lengthCm * parcel.widthCm * parcel.heightCm;
  const volKgRaw = volumeCm3Raw / divisor;
  const actKgRaw = parcel.actualWeightKg;

  let basis: ChargeBasis = 'equal';
  let chargeableRaw = actKgRaw;
  if (volKgRaw > actKgRaw + 1e-6) {
    basis = 'volumetric';
    chargeableRaw = volKgRaw;
  } else if (actKgRaw > volKgRaw + 1e-6) {
    basis = 'actual';
    chargeableRaw = actKgRaw;
  }

  const chargeableBeforeRoundKg = roundTo(chargeableRaw, 2);
  const chargeableKg = applyChargeRounding(chargeableRaw, rounding);

  return {
    id,
    label,
    valid: true,
    errors: {},
    lengthCm: parcel.lengthCm,
    widthCm: parcel.widthCm,
    heightCm: parcel.heightCm,
    volumeCm3: roundTo(volumeCm3Raw, 0),
    volumetricKgRaw: volKgRaw,
    volumetricKg: roundTo(volKgRaw, 2),
    volumetricLb: roundTo(volKgRaw * LB_PER_KG, 2),
    actualKgRaw: actKgRaw,
    actualKg: roundTo(actKgRaw, 2),
    actualLb: roundTo(actKgRaw * LB_PER_KG, 2),
    chargeableBeforeRoundKgRaw: chargeableRaw,
    chargeableBeforeRoundKg,
    chargeableKg,
    chargeableLb: roundTo(chargeableKg * LB_PER_KG, 2),
    basis,
  };
}

export function calcVolumetricWeight(input: VolumetricInput): VolumetricResult {
  const rounding = input.rounding ?? 'none';
  const divisorError = validateDivisor(input.divisor);
  const actKg =
    Number.isFinite(input.actualWeight)
      ? convertWeight(input.actualWeight, input.actualUnit, 'kg')
      : Number.NaN;

  const parcelRes = calcParcel(
    {
      lengthCm: input.lengthCm,
      widthCm: input.widthCm,
      heightCm: input.heightCm,
      actualWeightKg: actKg,
    },
    input.divisor,
    rounding,
    0
  );

  if (divisorError || !parcelRes.valid) {
    return {
      valid: false,
      divisorError,
      errors: parcelRes.errors,
      volumeCm3: 0,
      volumetricKg: 0,
      volumetricLb: 0,
      actualKg: 0,
      actualLb: 0,
      chargeableBeforeRoundKg: 0,
      chargeableKg: 0,
      chargeableLb: 0,
      rounding,
      basis: 'equal',
    };
  }

  return {
    valid: true,
    errors: {},
    volumeCm3: parcelRes.volumeCm3,
    volumetricKg: parcelRes.volumetricKg,
    volumetricLb: parcelRes.volumetricLb,
    actualKg: parcelRes.actualKg,
    actualLb: parcelRes.actualLb,
    chargeableBeforeRoundKg: parcelRes.chargeableBeforeRoundKg,
    chargeableKg: parcelRes.chargeableKg,
    chargeableLb: parcelRes.chargeableLb,
    rounding,
    basis: parcelRes.basis,
  };
}

export interface FeeInput {
  mode: FeeCalcMode;
  ratePerKg?: number | null;
  firstWeightKg?: number | null;
  firstWeightFee?: number | null;
  additionalRatePerKg?: number | null;
}

export interface FeeResult {
  hasFee: boolean;
  valid: boolean;
  error?: string;
  totalFee: number;
  summary: string;
}

export function calcShippingFee(chargeableKg: number, fee: FeeInput): FeeResult {
  if (!Number.isFinite(chargeableKg) || chargeableKg <= 0) {
    return { hasFee: false, valid: true, totalFee: 0, summary: '' };
  }

  if (fee.mode === 'flat') {
    if (fee.ratePerKg === null || fee.ratePerKg === undefined) {
      return { hasFee: false, valid: true, totalFee: 0, summary: '' };
    }
    if (!Number.isFinite(fee.ratePerKg) || fee.ratePerKg < 0) {
      return { hasFee: false, valid: false, error: '每千克運費唔可以係負數', totalFee: 0, summary: '' };
    }
    if (fee.ratePerKg === 0) {
      return { hasFee: false, valid: true, totalFee: 0, summary: '' };
    }
    const totalFee = roundTo(chargeableKg * fee.ratePerKg, 2);
    return {
      hasFee: true,
      valid: true,
      totalFee,
      summary: `按每kg ${formatHkdAmount(fee.ratePerKg)}估算：約${formatHkdAmount(totalFee)}`,
    };
  }

  // tiered: first weight + additional per kg
  const hasAny =
    fee.firstWeightKg !== null && fee.firstWeightKg !== undefined ||
    fee.firstWeightFee !== null && fee.firstWeightFee !== undefined ||
    fee.additionalRatePerKg !== null && fee.additionalRatePerKg !== undefined;

  if (!hasAny) {
    return { hasFee: false, valid: true, totalFee: 0, summary: '' };
  }

  const fw = fee.firstWeightKg ?? Number.NaN;
  const ff = fee.firstWeightFee ?? Number.NaN;
  const ar = fee.additionalRatePerKg ?? 0;

  if (!Number.isFinite(fw) || fw <= 0) {
    return { hasFee: false, valid: false, error: '首重重量必須大於0 kg', totalFee: 0, summary: '' };
  }
  if (!Number.isFinite(ff) || ff < 0) {
    return { hasFee: false, valid: false, error: '首重費用唔可以係負數或空白', totalFee: 0, summary: '' };
  }
  if (!Number.isFinite(ar) || ar < 0) {
    return { hasFee: false, valid: false, error: '續重每kg費用唔可以係負數', totalFee: 0, summary: '' };
  }

  const extraKg = Math.max(0, roundTo(chargeableKg - fw, 4));
  const totalFee = roundTo(ff + extraKg * ar, 2);
  const extraLabel = extraKg > 0 ? `+續重${roundTo(extraKg, 2)}kg` : '(未超首重)';
  return {
    hasFee: true,
    valid: true,
    totalFee,
    summary: `首重${fw}kg ${formatHkdAmount(ff)}${extraLabel}估算：約${formatHkdAmount(totalFee)}`,
  };
}

export interface MultiParcelResult {
  valid: boolean;
  divisorError?: string;
  divisor: number;
  rounding: ChargeRoundingMode;
  parcels: ParcelCalcResult[];
  totalVolumeCm3: number;
  totalVolumetricKg: number;
  totalVolumetricLb: number;
  totalActualKg: number;
  totalActualLb: number;
  totalChargeableBeforeRoundKg: number;
  totalChargeableKg: number;
  totalChargeableLb: number;
  combinedBasis: ChargeBasis;
  mergedChargeableBeforeRoundKg: number;
  fee: FeeResult;
}

export function calcMultiParcelVolumetric(opts: {
  parcels: ParcelInput[];
  divisor: number;
  rounding: ChargeRoundingMode;
  fee?: FeeInput;
}): MultiParcelResult {
  const divisorError = validateDivisor(opts.divisor);
  const parcels = opts.parcels.map((p, idx) =>
    calcParcel(p, opts.divisor, opts.rounding, idx)
  );
  const allValid = !divisorError && parcels.length > 0 && parcels.every((p) => p.valid);

  if (!allValid) {
    return {
      valid: false,
      divisorError,
      divisor: opts.divisor,
      rounding: opts.rounding,
      parcels,
      totalVolumeCm3: 0,
      totalVolumetricKg: 0,
      totalVolumetricLb: 0,
      totalActualKg: 0,
      totalActualLb: 0,
      totalChargeableBeforeRoundKg: 0,
      totalChargeableKg: 0,
      totalChargeableLb: 0,
      combinedBasis: 'equal',
      mergedChargeableBeforeRoundKg: 0,
      fee: { hasFee: false, valid: true, totalFee: 0, summary: '' },
    };
  }

  const totalVolumeCm3Raw = parcels.reduce((s, p) => s + p.lengthCm * p.widthCm * p.heightCm, 0);
  const totalVolKgRaw = parcels.reduce((s, p) => s + p.volumetricKgRaw, 0);
  const totalActKgRaw = parcels.reduce((s, p) => s + p.actualKgRaw, 0);
  const totalChargeBeforeRoundRaw = parcels.reduce((s, p) => s + p.chargeableBeforeRoundKgRaw, 0);
  const totalChargeKg = roundTo(
    parcels.reduce((s, p) => s + p.chargeableKg, 0),
    2
  );

  let combinedBasis: ChargeBasis = 'equal';
  if (parcels.length === 1) {
    combinedBasis = parcels[0].basis;
  } else if (totalVolKgRaw > totalActKgRaw + 1e-6) {
    combinedBasis = 'volumetric';
  } else if (totalActKgRaw > totalVolKgRaw + 1e-6) {
    combinedBasis = 'actual';
  }

  const mergedChargeableBeforeRoundKg = roundTo(Math.max(totalVolKgRaw, totalActKgRaw), 2);
  const fee = opts.fee
    ? calcShippingFee(totalChargeKg, opts.fee)
    : { hasFee: false, valid: true, totalFee: 0, summary: '' };

  return {
    valid: true,
    divisor: opts.divisor,
    rounding: opts.rounding,
    parcels,
    totalVolumeCm3: roundTo(totalVolumeCm3Raw, 0),
    totalVolumetricKg: roundTo(totalVolKgRaw, 2),
    totalVolumetricLb: roundTo(totalVolKgRaw * LB_PER_KG, 2),
    totalActualKg: roundTo(totalActKgRaw, 2),
    totalActualLb: roundTo(totalActKgRaw * LB_PER_KG, 2),
    totalChargeableBeforeRoundKg: roundTo(totalChargeBeforeRoundRaw, 2),
    totalChargeableKg: totalChargeKg,
    totalChargeableLb: roundTo(totalChargeKg * LB_PER_KG, 2),
    combinedBasis,
    mergedChargeableBeforeRoundKg,
    fee,
  };
}

function basisShortText(basis: ChargeBasis): string {
  if (basis === 'volumetric') return '以體積重計費';
  if (basis === 'actual') return '以實重計費';
  return '體積重與實重相同';
}

function roundingLabel(mode: ChargeRoundingMode): string {
  if (mode === '0.5') return '進位至0.5kg';
  if (mode === '1') return '進位至1kg';
  return '唔進位';
}

export function buildVolumetricCopyText(res: MultiParcelResult): string {
  if (!res.valid) return '';
  const lines: string[] = [];

  if (res.parcels.length === 1) {
    const p = res.parcels[0];
    lines.push(
      `尺寸：${roundTo(p.lengthCm, 2)}x${roundTo(p.widthCm, 2)}x${roundTo(p.heightCm, 2)}cm(${p.volumeCm3.toLocaleString('en-HK')}cm³)`
    );
    lines.push(`除數：/${roundTo(res.divisor, 2)}`);
    lines.push(`實重：${p.actualKg}kg`);
    lines.push(`體積重：${p.volumetricKg}kg`);
    if (res.rounding !== 'none') {
      lines.push(
        `計費重(${basisShortText(p.basis)})：進位前${p.chargeableBeforeRoundKg}kg -> ${roundingLabel(res.rounding)}為${p.chargeableKg}kg`
      );
    } else {
      lines.push(`最終計費重(${basisShortText(p.basis)})：${p.chargeableKg}kg`);
    }
  } else {
    lines.push(`共${res.parcels.length}件包裹(除數/${roundTo(res.divisor, 2)}，${roundingLabel(res.rounding)})：`);
    res.parcels.forEach((p, idx) => {
      lines.push(
        `包裹${idx + 1}：${roundTo(p.lengthCm, 2)}x${roundTo(p.widthCm, 2)}x${roundTo(p.heightCm, 2)}cm，實重${p.actualKg}kg，體積重${p.volumetricKg}kg，計費重${p.chargeableKg}kg`
      );
    });
    lines.push(`總實重：${res.totalActualKg}kg / 總體積重：${res.totalVolumetricKg}kg`);
    if (res.rounding !== 'none') {
      lines.push(
        `逐件計費重加總：進位前${res.totalChargeableBeforeRoundKg}kg -> 進位後${res.totalChargeableKg}kg`
      );
    } else {
      lines.push(`逐件計費重加總：${res.totalChargeableKg}kg`);
    }
    lines.push('註：合併計費定逐件計費以集運公司規則為準');
  }

  if (res.fee.hasFee && res.fee.valid) {
    lines.push(`估算運費：約${formatHkdAmount(res.fee.totalFee)}(${res.fee.summary})`);
  }

  return lines.join('\n');
}

export function buildVolumetricShareText(res: MultiParcelResult): string {
  const copyText = buildVolumetricCopyText(res);
  if (!copyText) return '';
  return buildResultShareText({
    icon: '📦',
    title: '集運/寄件體積重計數機',
    resultText: copyText,
    cta: '你都計吓件貨計幾重：',
    slug: 'volumetric-weight',
    url: '/tools/volumetric-weight/',
  });
}
