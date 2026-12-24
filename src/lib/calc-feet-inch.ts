const CM_PER_INCH = 2.54;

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

export function formatFeetInchFraction(totalInches: number, precisionDenom = 16): {
  feet: number;
  wholeInches: number;
  num: number;
  den: number;
  text: string;
} {
  const safeInches = Number.isFinite(totalInches) && totalInches > 0 ? totalInches : 0;
  const totalSixteenths = Math.round(safeInches * precisionDenom);
  const feet = Math.floor(totalSixteenths / (12 * precisionDenom));
  const remSixteenths = totalSixteenths - feet * 12 * precisionDenom;
  const wholeInches = Math.floor(remSixteenths / precisionDenom);
  const fracRaw = remSixteenths - wholeInches * precisionDenom;

  if (fracRaw === 0) {
    return {
      feet,
      wholeInches,
      num: 0,
      den: 1,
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
    text: `${feet}' ${inchPart}`,
  };
}

export interface FeetInchConversion {
  valid: boolean;
  cm: number;
  totalInches: number;
  feet: number;
  inchesDecimal: number;
  fractionText: string;
}

export function cmToFeetInch(cm: number): FeetInchConversion {
  if (!Number.isFinite(cm) || cm < 0) {
    return { valid: false, cm: 0, totalInches: 0, feet: 0, inchesDecimal: 0, fractionText: `0' 0"` };
  }
  const safeCm = Math.round(cm * 10000) / 10000;
  const totalInches = safeCm / CM_PER_INCH;
  const frac = formatFeetInchFraction(totalInches, 16);
  const feetFloor = Math.floor(totalInches / 12);
  const remInches = Math.round((totalInches - feetFloor * 12) * 1000) / 1000;
  return {
    valid: true,
    cm: safeCm,
    totalInches: Math.round(totalInches * 1000) / 1000,
    feet: feetFloor,
    inchesDecimal: remInches,
    fractionText: frac.text,
  };
}

export function feetInchToCm(feet: number, inchRaw: string): FeetInchConversion {
  const safeFeet = Number.isFinite(feet) && feet >= 0 ? feet : 0;
  const parsedInch = parseInchFraction(inchRaw);
  if (parsedInch === null || !Number.isFinite(feet) || feet < 0) {
    return { valid: false, cm: 0, totalInches: 0, feet: 0, inchesDecimal: 0, fractionText: `0' 0"` };
  }
  const totalInches = safeFeet * 12 + parsedInch;
  const cm = Math.round(totalInches * CM_PER_INCH * 100) / 100;
  const frac = formatFeetInchFraction(totalInches, 16);
  return {
    valid: true,
    cm,
    totalInches: Math.round(totalInches * 1000) / 1000,
    feet: Math.floor(totalInches / 12),
    inchesDecimal: Math.round((totalInches % 12) * 1000) / 1000,
    fractionText: frac.text,
  };
}

export function addSubtractFeetInch(
  feetA: number,
  inchRawA: string,
  op: 'add' | 'sub',
  feetB: number,
  inchRawB: string
): FeetInchConversion {
  const a = feetInchToCm(feetA, inchRawA);
  const b = feetInchToCm(feetB, inchRawB);
  if (!a.valid || !b.valid) {
    return { valid: false, cm: 0, totalInches: 0, feet: 0, inchesDecimal: 0, fractionText: `0' 0"` };
  }
  const totalInches = op === 'add' ? a.totalInches + b.totalInches : Math.max(0, a.totalInches - b.totalInches);
  const cm = Math.round(totalInches * CM_PER_INCH * 100) / 100;
  const frac = formatFeetInchFraction(totalInches, 16);
  return {
    valid: true,
    cm,
    totalInches: Math.round(totalInches * 1000) / 1000,
    feet: Math.floor(totalInches / 12),
    inchesDecimal: Math.round((totalInches % 12) * 1000) / 1000,
    fractionText: frac.text,
  };
}
