export interface PaperPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const PAPER_PRESETS: PaperPreset[] = [
  { id: 'A0', label: 'A0', widthMm: 841, heightMm: 1189 },
  { id: 'A1', label: 'A1', widthMm: 594, heightMm: 841 },
  { id: 'A2', label: 'A2', widthMm: 420, heightMm: 594 },
  { id: 'A3', label: 'A3', widthMm: 297, heightMm: 420 },
  { id: 'A4', label: 'A4', widthMm: 210, heightMm: 297 },
  { id: 'A5', label: 'A5', widthMm: 148, heightMm: 210 },
  { id: 'A6', label: 'A6', widthMm: 105, heightMm: 148 },
  { id: 'B4', label: 'B4', widthMm: 250, heightMm: 353 },
  { id: 'B5', label: 'B5', widthMm: 176, heightMm: 250 },
  { id: '4R', label: '4R相紙(4x6吋)', widthMm: 102, heightMm: 152 },
  { id: '5R', label: '5R相紙(5x7吋)', widthMm: 127, heightMm: 178 },
  { id: '8R', label: '8R相紙(8x10吋)', widthMm: 203, heightMm: 254 },
];

export interface PaperDimensionResult {
  widthMm: number;
  heightMm: number;
  widthCm: number;
  heightCm: number;
  widthIn: number;
  heightIn: number;
  widthPx: number;
  heightPx: number;
  bleedMm: number;
  dpi: number;
}

const MM_PER_IN = 25.4;

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcPaperSize(
  widthMm: number,
  heightMm: number,
  dpi: number,
  addBleed: boolean,
  bleedMm: number
): PaperDimensionResult {
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 300;
  const safeBleed = addBleed && Number.isFinite(bleedMm) && bleedMm > 0 ? bleedMm : 0;

  const wMm = (Number.isFinite(widthMm) && widthMm > 0 ? widthMm : 0) + safeBleed * 2;
  const hMm = (Number.isFinite(heightMm) && heightMm > 0 ? heightMm : 0) + safeBleed * 2;

  const wIn = wMm / MM_PER_IN;
  const hIn = hMm / MM_PER_IN;

  return {
    widthMm: round2(wMm),
    heightMm: round2(hMm),
    widthCm: round2(wMm / 10),
    heightCm: round2(hMm / 10),
    widthIn: round2(wIn),
    heightIn: round2(hIn),
    widthPx: Math.round(wIn * safeDpi),
    heightPx: Math.round(hIn * safeDpi),
    bleedMm: round2(safeBleed),
    dpi: Math.round(safeDpi),
  };
}
