const CM_PER_INCH = 2.54;
const MM_PER_INCH = 25.4;

export type InchPrecision = 8 | 16 | 32;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function parseInchFraction(raw: string): number | null {
  const s = raw.trim();
  if (!s) return 0;

  // Mixed fraction e.g. "12 3/4"
  const mixed = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den <= 0) return null;
    return whole + num / den;
  }

  // Simple fraction e.g. "3/8"
  const frac = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den <= 0) return null;
    return num / den;
  }

  // Decimal number
  const val = Number(s);
  if (!Number.isFinite(val) || val < 0) return null;
  return val;
}

export function formatFeetInchFraction(
  totalInches: number,
  precisionDenom: number = 16,
): {
  feet: number;
  wholeInches: number;
  num: number;
  den: number;
  roundedInches: number;
  errorInch: number;
  errorMm: number;
  text: string;
} {
  const safeInches = Number.isFinite(totalInches) && totalInches > 0 ? totalInches : 0;
  const totalParts = Math.round(safeInches * precisionDenom);
  const roundedInches = totalParts / precisionDenom;
  const errorInch = Math.round((roundedInches - safeInches) * 10000) / 10000;
  const errorMm = Math.round(errorInch * MM_PER_INCH * 100) / 100;

  const feet = Math.floor(totalParts / (12 * precisionDenom));
  const remParts = totalParts - feet * 12 * precisionDenom;
  const wholeInches = Math.floor(remParts / precisionDenom);
  const fracRaw = remParts - wholeInches * precisionDenom;

  if (fracRaw === 0) {
    return {
      feet,
      wholeInches,
      num: 0,
      den: 1,
      roundedInches,
      errorInch,
      errorMm,
      text: `${feet}' ${wholeInches}"`,
    };
  }
  const d = gcd(fracRaw, precisionDenom);
  const num = fracRaw / d;
  const den = precisionDenom / d;
  const inchPart = wholeInches > 0 ? `${wholeInches} ${num}/${den}"` : `${num}/${den}"`;
  return {
    feet,
    wholeInches,
    num,
    den,
    roundedInches,
    errorInch,
    errorMm,
    text: `${feet}' ${inchPart}`,
  };
}

export interface FeetInchConversion {
  valid: boolean;
  mm: number;
  cm: number;
  m: number;
  totalInches: number;
  feet: number;
  inchesDecimal: number;
  fractionText: string;
  precisionDenom: number;
  errorMm: number;
  errorInch: number;
}

function makeInvalid(precisionDenom: number): FeetInchConversion {
  return {
    valid: false,
    mm: 0,
    cm: 0,
    m: 0,
    totalInches: 0,
    feet: 0,
    inchesDecimal: 0,
    fractionText: `0' 0"`,
    precisionDenom,
    errorMm: 0,
    errorInch: 0,
  };
}

function buildFromTotalInches(
  rawInches: number,
  precisionDenom: number,
  canonicalCm?: number,
): FeetInchConversion {
  const safeInches = Math.max(0, rawInches);
  const exactCm = canonicalCm !== undefined ? canonicalCm : safeInches * CM_PER_INCH;
  const cm = Math.round(exactCm * 1000) / 1000;
  const mm = Math.round(exactCm * 10 * 100) / 100;
  const m = Math.round((exactCm / 100) * 10000) / 10000;
  const frac = formatFeetInchFraction(safeInches, precisionDenom);
  const feetFloor = Math.floor(safeInches / 12);
  const remInches = Math.round((safeInches - feetFloor * 12) * 1000) / 1000;
  return {
    valid: true,
    mm,
    cm,
    m,
    totalInches: Math.round(safeInches * 10000) / 10000,
    feet: feetFloor,
    inchesDecimal: remInches,
    fractionText: frac.text,
    precisionDenom,
    errorMm: frac.errorMm,
    errorInch: frac.errorInch,
  };
}

export function cmToFeetInch(cm: number, precisionDenom: InchPrecision = 16): FeetInchConversion {
  if (!Number.isFinite(cm) || cm < 0) return makeInvalid(precisionDenom);
  const totalInches = cm / CM_PER_INCH;
  return buildFromTotalInches(totalInches, precisionDenom, cm);
}

export function mmToFeetInch(mm: number, precisionDenom: InchPrecision = 16): FeetInchConversion {
  if (!Number.isFinite(mm) || mm < 0) return makeInvalid(precisionDenom);
  return cmToFeetInch(mm / 10, precisionDenom);
}

export function mToFeetInch(m: number, precisionDenom: InchPrecision = 16): FeetInchConversion {
  if (!Number.isFinite(m) || m < 0) return makeInvalid(precisionDenom);
  return cmToFeetInch(m * 100, precisionDenom);
}

export function feetInchToCm(
  feet: number,
  inchRaw: string,
  precisionDenom: InchPrecision = 16,
): FeetInchConversion {
  const safeFeet = Number.isFinite(feet) && feet >= 0 ? feet : 0;
  const parsedInch = parseInchFraction(inchRaw);
  if (parsedInch === null || !Number.isFinite(feet) || feet < 0) {
    return makeInvalid(precisionDenom);
  }
  const totalInches = safeFeet * 12 + parsedInch;
  return buildFromTotalInches(totalInches, precisionDenom);
}

export function addSubtractFeetInch(
  feetA: number,
  inchRawA: string,
  op: 'add' | 'sub',
  feetB: number,
  inchRawB: string,
  precisionDenom: InchPrecision = 16,
): FeetInchConversion {
  const a = feetInchToCm(feetA, inchRawA, precisionDenom);
  const b = feetInchToCm(feetB, inchRawB, precisionDenom);
  if (!a.valid || !b.valid) return makeInvalid(precisionDenom);
  const totalInches =
    op === 'add' ? a.totalInches + b.totalInches : Math.max(0, a.totalInches - b.totalInches);
  return buildFromTotalInches(totalInches, precisionDenom);
}

/**
 * 產生WhatsApp傳師傅單句尺寸格式(只供本機複製，唔入公開分享連結)
 */
export function buildMasterMessage(params: {
  itemName: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  precisionDenom?: InchPrecision;
}): string {
  const denom = params.precisionDenom ?? 16;
  const name = params.itemName.trim() || '傢俬/訂造櫃';
  const fmtDim = (cmVal: number) => {
    const c = cmToFeetInch(cmVal, denom);
    return `${Math.round(c.cm * 100) / 100}cm(${c.fractionText})`;
  };
  const parts: string[] = [];
  if (params.lengthCm > 0) parts.push(`長${fmtDim(params.lengthCm)}`);
  if (params.widthCm > 0) parts.push(`闊/深${fmtDim(params.widthCm)}`);
  if (params.heightCm > 0) parts.push(`高${fmtDim(params.heightCm)}`);
  if (parts.length === 0) return '';
  return `師傅你好，${name}參考尺寸：${parts.join(' × ')}，請以現場覆尺為準，唔該。`;
}
