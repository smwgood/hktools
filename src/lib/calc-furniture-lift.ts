export type LengthUnit = 'cm' | 'in';

export const CM_PER_INCH = 2.54;

export type FitStatus = 'empty' | 'invalid' | 'easy' | 'tight' | 'fail';

export interface FurnitureLiftInput {
  furnitureLengthCm: number | null;
  furnitureWidthCm: number | null;
  furnitureHeightCm: number | null;
  includePackaging: boolean;
  packagingMarginCm: number;
  liftWidthCm: number | null;
  liftDepthCm: number | null;
  liftHeightCm: number | null;
  doorWidthCm: number | null;
  doorHeightCm: number | null;
  homeDoorWidthCm?: number | null;
  homeDoorHeightCm?: number | null;
}

export interface OrientationMargins {
  orientW: number;
  orientD: number;
  orientH: number;
  widthAxis: 'length' | 'width' | 'height';
  depthAxis: 'length' | 'width' | 'height';
  heightAxis: 'length' | 'width' | 'height';
  doorWidthMargin: number;
  doorHeightMargin: number;
  liftWidthMargin: number;
  liftDepthMargin: number;
  liftHeightMargin: number;
  homeDoorWidthMargin: number | null;
  homeDoorHeightMargin: number | null;
  minMargin: number;
  passesAll: boolean;
  failures: { gate: '𨋢門' | '內籠' | '大門'; label: string; deficitCm: number }[];
  orientationText: string;
  shortOrientationLabel: string;
}

export interface FurnitureLiftResult {
  status: FitStatus;
  errorMessage?: string;
  effectiveFurnitureCm?: { length: number; width: number; height: number };
  homeDoorChecked: boolean;
  homeDoorNote: string;
  best?: OrientationMargins;
  allFailureLabels: string[];
  shareText: string;
  warningText?: string;
}

const MAX_REASONABLE_CM = 10000;

export function cmToInchDisplay(cm: number): number {
  return Math.round((cm / CM_PER_INCH) * 100) / 100;
}

export function inchToCm(inch: number): number {
  return Math.round(inch * CM_PER_INCH * 100) / 100;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function fmtNum(val: number): string {
  const r = round1(val);
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

const AXIS_LABEL: Record<'length' | 'width' | 'height', string> = {
  length: '長度',
  width: '闊度',
  height: '高度',
};

function describeOrientation(
  heightAxis: 'length' | 'width' | 'height',
  widthAxis: 'length' | 'width' | 'height',
  depthAxis: 'length' | 'width' | 'height'
): { full: string; short: string } {
  if (heightAxis === 'length') {
    return {
      full: `將傢俬打直企，${AXIS_LABEL[heightAxis]}向上(${AXIS_LABEL[widthAxis]}對門闊、${AXIS_LABEL[depthAxis]}入內籠深)`,
      short: '需打直企',
    };
  }
  if (heightAxis === 'width') {
    return {
      full: `將傢俬側放直企，${AXIS_LABEL[heightAxis]}向上(${AXIS_LABEL[widthAxis]}對門闊、${AXIS_LABEL[depthAxis]}入內籠深)`,
      short: '需側放直企',
    };
  }
  return {
    full: `按原本方向平擺，${AXIS_LABEL[heightAxis]}向上(${AXIS_LABEL[widthAxis]}對門闊、${AXIS_LABEL[depthAxis]}入內籠深)`,
    short: '正常擺放',
  };
}

function checkPositiveFinite(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_REASONABLE_CM;
}

export function checkFurnitureLift(input: FurnitureLiftInput): FurnitureLiftResult {
  const required = [
    input.furnitureLengthCm,
    input.furnitureWidthCm,
    input.furnitureHeightCm,
    input.liftWidthCm,
    input.liftDepthCm,
    input.liftHeightCm,
    input.doorWidthCm,
    input.doorHeightCm,
  ];

  // Empty check
  if (required.some((v) => v === null || v === undefined || Number.isNaN(v))) {
    return {
      status: 'empty',
      homeDoorChecked: false,
      homeDoorNote: '',
      allFailureLabels: [],
      shareText: '',
    };
  }

  // Zero / negative / extreme validation
  if (required.some((v) => !Number.isFinite(v!) || v! <= 0)) {
    return {
      status: 'invalid',
      errorMessage: '所有必填尺寸必須大於0cm。',
      homeDoorChecked: false,
      homeDoorNote: '',
      allFailureLabels: [],
      shareText: '',
    };
  }
  if (required.some((v) => v! > MAX_REASONABLE_CM)) {
    return {
      status: 'invalid',
      errorMessage: '輸入數值過大(上限10,000cm)，請檢查單位是否正確。',
      homeDoorChecked: false,
      homeDoorNote: '',
      allFailureLabels: [],
      shareText: '',
    };
  }

  const hasHomeW = input.homeDoorWidthCm !== null && input.homeDoorWidthCm !== undefined;
  const hasHomeH = input.homeDoorHeightCm !== null && input.homeDoorHeightCm !== undefined;
  if (hasHomeW !== hasHomeH) {
    return {
      status: 'invalid',
      errorMessage: '大門尺寸請同時填寫闊度與高度，或同時留空以跳過。',
      homeDoorChecked: false,
      homeDoorNote: '',
      allFailureLabels: [],
      shareText: '',
    };
  }
  const homeDoorChecked = hasHomeW && hasHomeH;
  if (homeDoorChecked) {
    if (!checkPositiveFinite(input.homeDoorWidthCm) || !checkPositiveFinite(input.homeDoorHeightCm)) {
      return {
        status: 'invalid',
        errorMessage: '大門尺寸必須介乎大於0至10,000cm。',
        homeDoorChecked: false,
        homeDoorNote: '',
        allFailureLabels: [],
        shareText: '',
      };
    }
  }

  const pkg = input.includePackaging
    ? Number.isFinite(input.packagingMarginCm) && input.packagingMarginCm >= 0 && input.packagingMarginCm <= 200
      ? input.packagingMarginCm
      : 0
    : 0;

  const effL = round1(input.furnitureLengthCm! + pkg);
  const effW = round1(input.furnitureWidthCm! + pkg);
  const effH = round1(input.furnitureHeightCm! + pkg);

  const liftW = input.liftWidthCm!;
  const liftD = input.liftDepthCm!;
  const liftH = input.liftHeightCm!;
  const doorW = input.doorWidthCm!;
  const doorH = input.doorHeightCm!;
  const homeW = homeDoorChecked ? input.homeDoorWidthCm! : null;
  const homeH = homeDoorChecked ? input.homeDoorHeightCm! : null;

  const dims: Array<{ axis: 'length' | 'width' | 'height'; val: number }> = [
    { axis: 'length', val: effL },
    { axis: 'width', val: effW },
    { axis: 'height', val: effH },
  ];

  const perms: Array<[number, number, number]> = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];

  const evaluated: OrientationMargins[] = perms.map(([wi, di, hi]) => {
    const orientW = dims[wi].val;
    const orientD = dims[di].val;
    const orientH = dims[hi].val;
    const widthAxis = dims[wi].axis;
    const depthAxis = dims[di].axis;
    const heightAxis = dims[hi].axis;

    const doorWidthMargin = round1(doorW - orientW);
    const doorHeightMargin = round1(doorH - orientH);
    const liftWidthMargin = round1(liftW - orientW);
    const liftDepthMargin = round1(liftD - orientD);
    const liftHeightMargin = round1(liftH - orientH);
    const homeDoorWidthMargin = homeW !== null ? round1(homeW - orientW) : null;
    const homeDoorHeightMargin = homeH !== null ? round1(homeH - orientH) : null;

    const failures: OrientationMargins['failures'] = [];
    if (doorWidthMargin < 0) {
      failures.push({ gate: '𨋢門', label: `𨋢門闊度(差${fmtNum(-doorWidthMargin)}cm)`, deficitCm: -doorWidthMargin });
    }
    if (doorHeightMargin < 0) {
      failures.push({ gate: '𨋢門', label: `𨋢門高度(差${fmtNum(-doorHeightMargin)}cm)`, deficitCm: -doorHeightMargin });
    }
    if (liftWidthMargin < 0) {
      failures.push({ gate: '內籠', label: `內籠闊度(差${fmtNum(-liftWidthMargin)}cm)`, deficitCm: -liftWidthMargin });
    }
    if (liftDepthMargin < 0) {
      failures.push({ gate: '內籠', label: `內籠深度(差${fmtNum(-liftDepthMargin)}cm)`, deficitCm: -liftDepthMargin });
    }
    if (liftHeightMargin < 0) {
      failures.push({ gate: '內籠', label: `內籠高度(差${fmtNum(-liftHeightMargin)}cm)`, deficitCm: -liftHeightMargin });
    }
    if (homeDoorWidthMargin !== null && homeDoorWidthMargin < 0) {
      failures.push({ gate: '大門', label: `大門闊度(差${fmtNum(-homeDoorWidthMargin)}cm)`, deficitCm: -homeDoorWidthMargin });
    }
    if (homeDoorHeightMargin !== null && homeDoorHeightMargin < 0) {
      failures.push({ gate: '大門', label: `大門高度(差${fmtNum(-homeDoorHeightMargin)}cm)`, deficitCm: -homeDoorHeightMargin });
    }

    const margins = [doorWidthMargin, doorHeightMargin, liftWidthMargin, liftDepthMargin, liftHeightMargin];
    if (homeDoorWidthMargin !== null) margins.push(homeDoorWidthMargin);
    if (homeDoorHeightMargin !== null) margins.push(homeDoorHeightMargin);
    const minMargin = Math.min(...margins);
    const desc = describeOrientation(heightAxis, widthAxis, depthAxis);

    return {
      orientW,
      orientD,
      orientH,
      widthAxis,
      depthAxis,
      heightAxis,
      doorWidthMargin,
      doorHeightMargin,
      liftWidthMargin,
      liftDepthMargin,
      liftHeightMargin,
      homeDoorWidthMargin,
      homeDoorHeightMargin,
      minMargin,
      passesAll: failures.length === 0,
      failures,
      orientationText: desc.full,
      shortOrientationLabel: desc.short,
    };
  });

  // Pick passing orientation with largest minimum margin; otherwise orientation with highest minMargin (smallest deficit)
  const passing = evaluated.filter((e) => e.passesAll);
  const best = (passing.length > 0 ? passing : evaluated).sort((a, b) => {
    if (b.minMargin !== a.minMargin) return b.minMargin - a.minMargin;
    // Prefer normal upright (heightAxis === 'height') on exact ties
    if (a.heightAxis === 'height' && b.heightAxis !== 'height') return -1;
    if (b.heightAxis === 'height' && a.heightAxis !== 'height') return 1;
    return 0;
  })[0];

  const homeDoorNote = homeDoorChecked
    ? '已連同大門尺寸一併檢查'
    : '未填大門尺寸，已跳過大門檢查';

  let status: FitStatus;
  let warningText: string | undefined;
  let statusSummary: string;

  if (best.passesAll) {
    if (best.minMargin > 5) {
      status = 'easy';
      statusSummary = `輕鬆入到(${best.shortOrientationLabel})`;
    } else {
      status = 'tight';
      warningText = '量度誤差及包裝都可能令傢俬無法進入';
      statusSummary = `僅僅入到(${best.shortOrientationLabel})`;
    }
  } else {
    status = 'fail';
    statusSummary = '入唔到';
  }

  // Build clear failure summary including key blocker gates across orientations
  const allFailureLabels: string[] = [];
  if (status === 'fail') {
    for (const f of best.failures) {
      if (!allFailureLabels.includes(f.label)) allFailureLabels.push(f.label);
    }
    // Also surface door-width deficit when another intuitive orientation (e.g. non-edge-on) fails at the lift door
    const doorWidthFail = evaluated
      .flatMap((e) => e.failures)
      .filter((f) => f.label.startsWith('𨋢門闊度'))
      .sort((a, b) => a.deficitCm - b.deficitCm)[0];
    if (doorWidthFail && !allFailureLabels.some((lbl) => lbl.startsWith('𨋢門闊度'))) {
      allFailureLabels.unshift(doorWidthFail.label);
    }
  }

  const fText = `${fmtNum(effL)}×${fmtNum(effW)}×${fmtNum(effH)}cm`;
  const lText = `${fmtNum(liftW)}×${fmtNum(liftD)}×${fmtNum(liftH)}cm`;
  const dText = `${fmtNum(doorW)}×${fmtNum(doorH)}cm`;
  const hText = homeDoorChecked ? `，大門${fmtNum(homeW!)}×${fmtNum(homeH!)}cm` : '';
  const shareText = `傢俬${fText}，𨋢內籠${lText}，𨋢門${dText}${hText}，852kit判斷：${statusSummary}。請幫忙確認。`;

  return {
    status,
    effectiveFurnitureCm: { length: effL, width: effW, height: effH },
    homeDoorChecked,
    homeDoorNote,
    best,
    allFailureLabels,
    shareText,
    warningText,
  };
}
