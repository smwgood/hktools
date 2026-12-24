export type AreaUnit = 'sqft' | 'sqm' | 'ping';
export type LengthUnit = 'in' | 'ft' | 'cm' | 'm';

export const SQFT_PER_SQM = 10.7639104;
export const SQM_PER_PING = 3.305785;

export const CM_PER_IN = 2.54;
export const CM_PER_FT = 30.48;
export const CM_PER_M = 100;

export interface AreaValues {
  sqft: number;
  sqm: number;
  ping: number;
}

export interface LengthValues {
  in: number;
  ft: number;
  cm: number;
  m: number;
}

function sanitize(value: number): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function convertArea(value: number, from: AreaUnit): AreaValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  let sqm = 0;
  if (from === 'sqm') {
    sqm = v;
  } else if (from === 'sqft') {
    sqm = v / SQFT_PER_SQM;
  } else {
    sqm = v * SQM_PER_PING;
  }

  return {
    sqft: roundTo(from === 'sqft' ? v : sqm * SQFT_PER_SQM, 2),
    sqm: roundTo(from === 'sqm' ? v : sqm, 2),
    ping: roundTo(from === 'ping' ? v : sqm / SQM_PER_PING, 2),
  };
}

export function convertLength(value: number, from: LengthUnit): LengthValues | null {
  const v = sanitize(value);
  if (v === null) return null;

  let cm = 0;
  if (from === 'cm') {
    cm = v;
  } else if (from === 'in') {
    cm = v * CM_PER_IN;
  } else if (from === 'ft') {
    cm = v * CM_PER_FT;
  } else {
    cm = v * CM_PER_M;
  }

  return {
    in: roundTo(from === 'in' ? v : cm / CM_PER_IN, 2),
    ft: roundTo(from === 'ft' ? v : cm / CM_PER_FT, 3),
    cm: roundTo(from === 'cm' ? v : cm, 2),
    m: roundTo(from === 'm' ? v : cm / CM_PER_M, 3),
  };
}
