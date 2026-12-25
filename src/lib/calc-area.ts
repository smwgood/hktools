import { formatHkdAmount } from './currency';
import { buildResultShareText } from './share';

export type AreaUnit = 'sqft' | 'sqm' | 'ping' | 'mu' | 'ha';
export type LengthUnit = 'mm' | 'cm' | 'm' | 'in' | 'ft';

export const SQFT_PER_SQM = 10.7639104;
export const SQM_PER_PING = 3.305785;
export const SQM_PER_MU = 2000 / 3; // 中國市畝(約666.67平方米)
export const SQM_PER_HA = 10000;

export const CM_PER_MM = 0.1;
export const CM_PER_IN = 2.54;
export const CM_PER_FT = 30.48;
export const CM_PER_M = 100;

export interface AreaValues {
  sqft: number;
  sqm: number;
  ping: number;
  mu: number;
  ha: number;
  rawSqm: number;
}

export interface LengthValues {
  mm: number;
  cm: number;
  m: number;
  in: number;
  ft: number;
  rawCm: number;
}

export interface FeetInchesResult {
  totalInches: number;
  normalizedFeet: number;
  normalizedInches: number;
  didCarry: boolean;
  lengths: LengthValues;
}

export interface PropertyAreaInput {
  name?: string;
  saleable?: number;
  saleableUnit: 'sqft' | 'sqm';
  gross?: number;
  grossUnit: 'sqft' | 'sqm';
  priceHkd?: number;
}

export interface PropertyAreaResult {
  saleable?: AreaValues;
  gross?: AreaValues;
  efficiencyPercent?: number;
  efficiencyWarning?: string;
  saleablePricePerSqft?: number;
  grossPricePerSqft?: number;
  saleablePricePerSqm?: number;
  saleablePricePerPing?: number;
  hasAnyData: boolean;
  errors: {
    saleable?: string;
    gross?: string;
    priceHkd?: string;
  };
}

export interface RectAreaInput {
  length1?: number;
  width1?: number;
  length1Unit: LengthUnit;
  width1Unit: LengthUnit;
  length2?: number;
  width2?: number;
  length2Unit?: LengthUnit;
  width2Unit?: LengthUnit;
  deduct?: number;
  deductUnit?: 'sqft' | 'sqm' | 'ping';
}

export interface RectAreaResult {
  valid: boolean;
  hasPart1: boolean;
  hasPart2: boolean;
  part1?: AreaValues;
  part2?: AreaValues;
  gross?: AreaValues;
  deduct?: AreaValues;
  net?: AreaValues;
  deductTooBig: boolean;
  warning?: string;
  errors: {
    part1?: string;
    part2?: string;
    deduct?: string;
  };
}

export interface AreaReferenceItem {
  id: string;
  label: string;
  sqft: number;
  note: string;
}

export const AREA_REFERENCES: AreaReferenceItem[] = [
  { id: 'a4', label: 'A4紙', sqft: 0.67, note: '21×29.7cm' },
  { id: 'bed', label: '雙人床', sqft: 32.3, note: '約1.5×2m' },
  { id: 'parking', label: '私家車位', sqft: 134.5, note: '約2.5×5m' },
  { id: 'flat250', label: '250呎單位', sqft: 250, note: '細單位' },
  { id: 'flat400', label: '400呎單位', sqft: 400, note: '常見兩房' },
  { id: 'flat700', label: '700呎單位', sqft: 700, note: '家庭單位' },
];

function sanitize(value: number): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * 依數值大小自動調整小數位，避免小面積(如1平方呎)只留兩位導致嚴重誤差，
 * 亦避免大數塞一堆無意義小數。
 */
export function smartRound(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  const abs = Math.abs(value);
  if (abs < 0.01) return roundTo(value, 5);
  if (abs < 1) return roundTo(value, 4);
  if (abs < 10) return roundTo(value, 3);
  if (abs < 1000) return roundTo(value, 2);
  return roundTo(value, 1);
}

export function formatSmartNumber(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  const rounded = smartRound(value);
  return rounded.toLocaleString('en-HK', { maximumFractionDigits: 5 });
}

export function formatSmartInputValue(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  return String(smartRound(value));
}

export function formatPricePerUnit(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const rounded = Math.round(amount * 10) / 10;
  return formatHkdAmount(rounded);
}

export function areaToSqm(value: number, unit: AreaUnit): number {
  switch (unit) {
    case 'sqm':
      return value;
    case 'sqft':
      return value / SQFT_PER_SQM;
    case 'ping':
      return value * SQM_PER_PING;
    case 'mu':
      return value * SQM_PER_MU;
    case 'ha':
      return value * SQM_PER_HA;
  }
}

export function lengthToCm(value: number, unit: LengthUnit): number {
  switch (unit) {
    case 'cm':
      return value;
    case 'mm':
      return value * CM_PER_MM;
    case 'in':
      return value * CM_PER_IN;
    case 'ft':
      return value * CM_PER_FT;
    case 'm':
      return value * CM_PER_M;
  }
}

export function convertArea(value: number, from: AreaUnit): AreaValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  const sqm = areaToSqm(v, from);
  return {
    sqft: from === 'sqft' ? v : smartRound(sqm * SQFT_PER_SQM),
    sqm: from === 'sqm' ? v : smartRound(sqm),
    ping: from === 'ping' ? v : smartRound(sqm / SQM_PER_PING),
    mu: from === 'mu' ? v : smartRound(sqm / SQM_PER_MU),
    ha: from === 'ha' ? v : smartRound(sqm / SQM_PER_HA),
    rawSqm: sqm,
  };
}

export function convertLength(value: number, from: LengthUnit): LengthValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  const cm = lengthToCm(v, from);
  return {
    mm: from === 'mm' ? v : smartRound(cm / CM_PER_MM),
    cm: from === 'cm' ? v : smartRound(cm),
    m: from === 'm' ? v : smartRound(cm / CM_PER_M),
    in: from === 'in' ? v : smartRound(cm / CM_PER_IN),
    ft: from === 'ft' ? v : smartRound(cm / CM_PER_FT),
    rawCm: cm,
  };
}

export function convertFeetInches(feet: number, inches: number): FeetInchesResult | null {
  const ft = sanitize(feet);
  const inch = sanitize(inches);
  if (ft === null || inch === null) return null;

  const didCarry = inch >= 12;
  const extraFt = Math.floor(inch / 12);
  const normalizedFeet = ft + extraFt;
  const normalizedInches = roundTo(inch - extraFt * 12, 2);
  const totalInches = roundTo(ft * 12 + inch, 4);
  const lengths = convertLength(totalInches, 'in')!;

  return {
    totalInches,
    normalizedFeet,
    normalizedInches,
    didCarry,
    lengths,
  };
}

export function calcPropertyMetrics(input: PropertyAreaInput): PropertyAreaResult {
  const errors: PropertyAreaResult['errors'] = {};
  let saleable: AreaValues | undefined;
  let gross: AreaValues | undefined;

  if (input.saleable !== undefined) {
    if (!Number.isFinite(input.saleable) || input.saleable < 0) {
      errors.saleable = '實用面積唔可以係負數';
    } else if (input.saleable > 0) {
      saleable = convertArea(input.saleable, input.saleableUnit) ?? undefined;
    }
  }

  if (input.gross !== undefined) {
    if (!Number.isFinite(input.gross) || input.gross < 0) {
      errors.gross = '建築面積唔可以係負數';
    } else if (input.gross > 0) {
      gross = convertArea(input.gross, input.grossUnit) ?? undefined;
    }
  }

  let validPrice: number | undefined;
  if (input.priceHkd !== undefined) {
    if (!Number.isFinite(input.priceHkd) || input.priceHkd < 0) {
      errors.priceHkd = '售價/租金唔可以係負數';
    } else if (input.priceHkd > 0) {
      validPrice = input.priceHkd;
    }
  }

  const hasAnyData = Boolean(saleable || gross || validPrice);
  const result: PropertyAreaResult = {
    saleable,
    gross,
    hasAnyData,
    errors,
  };

  if (saleable && gross && gross.rawSqm > 0) {
    const eff = (saleable.rawSqm / gross.rawSqm) * 100;
    result.efficiencyPercent = roundTo(eff, 1);
    if (saleable.rawSqm > gross.rawSqm + 1e-6) {
      result.efficiencyWarning = '實用面積大過建築面積，請檢查係咪填錯口徑或單位。';
    }
  }

  if (validPrice !== undefined) {
    if (saleable && saleable.rawSqm > 0) {
      const sSqft = saleable.rawSqm * SQFT_PER_SQM;
      const sPing = saleable.rawSqm / SQM_PER_PING;
      result.saleablePricePerSqft = roundTo(validPrice / sSqft, 1);
      result.saleablePricePerSqm = roundTo(validPrice / saleable.rawSqm, 1);
      result.saleablePricePerPing = roundTo(validPrice / sPing, 1);
    }
    if (gross && gross.rawSqm > 0) {
      const gSqft = gross.rawSqm * SQFT_PER_SQM;
      result.grossPricePerSqft = roundTo(validPrice / gSqft, 1);
    }
  }

  return result;
}

export function calcRectArea(input: RectAreaInput): RectAreaResult {
  const errors: RectAreaResult['errors'] = {};
  let part1: AreaValues | undefined;
  let part2: AreaValues | undefined;

  const hasL1 = input.length1 !== undefined && Number.isFinite(input.length1);
  const hasW1 = input.width1 !== undefined && Number.isFinite(input.width1);
  if (hasL1 || hasW1) {
    if (!hasL1 || !hasW1 || input.length1! < 0 || input.width1! < 0) {
      errors.part1 = '請填妥第一組有效正數長同闊';
    } else if (input.length1! > 0 && input.width1! > 0) {
      const lCm = lengthToCm(input.length1!, input.length1Unit);
      const wCm = lengthToCm(input.width1!, input.width1Unit);
      const sqm = (lCm * wCm) / 10000;
      part1 = convertArea(sqm, 'sqm') ?? undefined;
    }
  }

  const hasL2 = input.length2 !== undefined && Number.isFinite(input.length2);
  const hasW2 = input.width2 !== undefined && Number.isFinite(input.width2);
  if (hasL2 || hasW2) {
    if (!hasL2 || !hasW2 || input.length2! < 0 || input.width2! < 0) {
      errors.part2 = '請填妥第二組有效正數長同闊(或留空)';
    } else if (input.length2! > 0 && input.width2! > 0) {
      const lCm = lengthToCm(input.length2!, input.length2Unit ?? input.length1Unit);
      const wCm = lengthToCm(input.width2!, input.width2Unit ?? input.width1Unit);
      const sqm = (lCm * wCm) / 10000;
      part2 = convertArea(sqm, 'sqm') ?? undefined;
    }
  }

  let deduct: AreaValues | undefined;
  if (input.deduct !== undefined && Number.isFinite(input.deduct)) {
    if (input.deduct < 0) {
      errors.deduct = '扣減面積唔可以係負數';
    } else if (input.deduct > 0) {
      deduct = convertArea(input.deduct, input.deductUnit ?? 'sqm') ?? undefined;
    }
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors || (!part1 && !part2)) {
    return {
      valid: false,
      hasPart1: Boolean(part1),
      hasPart2: Boolean(part2),
      part1,
      part2,
      deduct,
      deductTooBig: false,
      errors,
    };
  }

  const grossSqm = (part1?.rawSqm ?? 0) + (part2?.rawSqm ?? 0);
  const gross = convertArea(grossSqm, 'sqm')!;
  const deductSqm = deduct?.rawSqm ?? 0;

  if (deductSqm > grossSqm + 1e-6) {
    return {
      valid: false,
      hasPart1: Boolean(part1),
      hasPart2: Boolean(part2),
      part1,
      part2,
      gross,
      deduct,
      deductTooBig: true,
      warning: '扣減面積大過總面積，請檢查扣減數值或單位。',
      errors,
    };
  }

  const netSqm = Math.max(0, grossSqm - deductSqm);
  const net = convertArea(netSqm, 'sqm')!;

  return {
    valid: true,
    hasPart1: Boolean(part1),
    hasPart2: Boolean(part2),
    part1,
    part2,
    gross,
    deduct,
    net,
    deductTooBig: false,
    errors,
  };
}

export function buildAreaCopyText(opts: {
  area: AreaValues | null;
  length: LengthValues | null;
  property?: PropertyAreaResult | null;
  rect?: RectAreaResult | null;
}): string {
  const lines: string[] = [];

  if (opts.area) {
    lines.push(
      `面積：${formatSmartNumber(opts.area.sqft)}平方呎 = ${formatSmartNumber(opts.area.sqm)}平方米 = ${formatSmartNumber(opts.area.ping)}坪`
    );
  }
  if (opts.length) {
    lines.push(
      `長度：${formatSmartNumber(opts.length.cm)}cm = ${formatSmartNumber(opts.length.m)}m = ${formatSmartNumber(opts.length.in)}吋 = ${formatSmartNumber(opts.length.ft)}呎`
    );
  }
  if (opts.property?.hasAnyData) {
    if (opts.property.efficiencyPercent !== undefined && !opts.property.efficiencyWarning) {
      lines.push(`實用率：${opts.property.efficiencyPercent}%`);
    }
    if (opts.property.saleablePricePerSqft !== undefined) {
      lines.push(`實用呎價：${formatPricePerUnit(opts.property.saleablePricePerSqft)}/平方呎`);
    }
    if (opts.property.grossPricePerSqft !== undefined) {
      lines.push(`建築呎價：${formatPricePerUnit(opts.property.grossPricePerSqft)}/平方呎`);
    }
  }
  if (opts.rect?.valid && opts.rect.net) {
    lines.push(
      `長×闊淨面積：${formatSmartNumber(opts.rect.net.sqm)}平方米 = ${formatSmartNumber(opts.rect.net.sqft)}平方呎 = ${formatSmartNumber(opts.rect.net.ping)}坪`
    );
  }

  return lines.join('\n');
}

export function buildAreaShareText(opts: {
  area: AreaValues | null;
  length: LengthValues | null;
  property?: PropertyAreaResult | null;
  rect?: RectAreaResult | null;
}): string {
  const clean = buildAreaCopyText(opts);
  if (!clean) return '';
  return buildResultShareText({
    icon: '📐',
    title: '呎/米/坪換算結果',
    resultText: clean,
    cta: '你都可以用呢個工具即刻換算：',
    slug: 'area-converter',
    url: '/tools/area-converter/',
  });
}
