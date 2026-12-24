export interface ScreenSizeInput {
  diagonalInches: number; // 對角線吋數
  aspectW: number; // 長寬比闊(預設16)
  aspectH: number; // 長寬比高(預設9)
  resW: number; // 橫向像素(如1920/3840)
  resH: number; // 縱向像素(如1080/2160)
}

export interface ScreenSizeResult {
  valid: boolean;
  widthIn: number;
  heightIn: number;
  widthCm: number;
  heightCm: number;
  areaCm2: number;
  ppi: number;
  viewDistMinM: number; // 參考最近觀看距離(m)
  viewDistMaxM: number; // 參考最遠觀看距離(m)
}

const CM_PER_IN = 2.54;

function pos(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcScreenSize(input: ScreenSizeInput): ScreenSizeResult {
  const diag = pos(input.diagonalInches);
  const aw = pos(input.aspectW);
  const ah = pos(input.aspectH);
  const rw = pos(input.resW);
  const rh = pos(input.resH);

  if (diag === 0 || aw === 0 || ah === 0) {
    return {
      valid: false,
      widthIn: 0,
      heightIn: 0,
      widthCm: 0,
      heightCm: 0,
      areaCm2: 0,
      ppi: 0,
      viewDistMinM: 0,
      viewDistMaxM: 0,
    };
  }

  const ratioDiag = Math.sqrt(aw * aw + ah * ah);
  const widthIn = (diag * aw) / ratioDiag;
  const heightIn = (diag * ah) / ratioDiag;

  const widthCm = widthIn * CM_PER_IN;
  const heightCm = heightIn * CM_PER_IN;
  const areaCm2 = widthCm * heightCm;

  const ppi = rw > 0 && rh > 0 ? Math.sqrt(rw * rw + rh * rh) / diag : 0;

  // 常見客廳觀看距離經驗區間：對角線長度約1.2至2.0倍(4K偏近，1080p偏遠)
  const diagM = (diag * CM_PER_IN) / 100;
  const isHighRes = rw >= 3840;
  const viewDistMinM = diagM * (isHighRes ? 1.2 : 1.5);
  const viewDistMaxM = diagM * (isHighRes ? 1.8 : 2.5);

  return {
    valid: true,
    widthIn: round2(widthIn),
    heightIn: round2(heightIn),
    widthCm: round1(widthCm),
    heightCm: round1(heightCm),
    areaCm2: Math.round(areaCm2),
    ppi: Math.round(ppi),
    viewDistMinM: round2(viewDistMinM),
    viewDistMaxM: round2(viewDistMaxM),
  };
}
