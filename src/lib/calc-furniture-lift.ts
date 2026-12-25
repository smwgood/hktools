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

export interface OrientationFailure {
  gate: '𨋢門' | '內籠' | '大門';
  fieldLabel: string;
  deficitCm: number;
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
  failures: OrientationFailure[];
  orientationText: string;
  shortOrientationLabel: string;
}

export interface FurnitureLiftResult {
  status: FitStatus;
  errorMessage?: string;
  effectiveFurnitureCm?: { length: number; width: number; height: number };
  packagingAppliedPerSideCm: number;
  liftCm?: { width: number; depth: number; height: number };
  doorCm?: { width: number; height: number };
  homeDoorCm?: { width: number; height: number } | null;
  homeDoorChecked: boolean;
  homeDoorNote: string;
  best?: OrientationMargins;
  allFailureLabels: string[];
  shareText: string;
  warningText?: string;
}

const MAX_REASONABLE_CM = 10000;

export function cmToInch(cm: number): number {
  return cm / CM_PER_INCH;
}

export function inchToCm(inch: number): number {
  return inch * CM_PER_INCH;
}

export function formatLength(cm: number, unit: LengthUnit = 'cm'): string {
  if (unit === 'in') {
    const val = Math.round(cmToInch(cm) * 10) / 10;
    return `${val.toFixed(1)}吋`;
  }
  const r = Math.round(cm * 10) / 10;
  return `${Number.isInteger(r) ? r : r.toFixed(1)}cm`;
}

export function formatRawNum(cm: number, unit: LengthUnit = 'cm'): string {
  if (unit === 'in') {
    return (Math.round(cmToInch(cm) * 10) / 10).toFixed(1);
  }
  const r = Math.round(cm * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function formatSignedMargin(cm: number, unit: LengthUnit = 'cm'): string {
  const num = unit === 'in' ? Math.round(cmToInch(cm) * 10) / 10 : Math.round(cm * 10) / 10;
  const suffix = unit === 'in' ? '吋' : 'cm';
  const normalized = Object.is(num, -0) ? 0 : num;
  const absText = unit === 'in' ? Math.abs(normalized).toFixed(1) : Number.isInteger(normalized) ? String(Math.abs(normalized)) : Math.abs(normalized).toFixed(1);
  if (normalized > 0) return `+${absText}${suffix}`;
  if (normalized < 0) return `-${absText}${suffix}`;
  return `${unit === 'in' ? '0.0' : '0'}${suffix}`;
}

export function formatUnitTriple(l: number, w: number, h: number, unit: LengthUnit): string {
  const suffix = unit === 'in' ? '吋' : 'cm';
  return `${formatRawNum(l, unit)}×${formatRawNum(w, unit)}×${formatRawNum(h, unit)}${suffix}`;
}

export function formatUnitPair(a: number, b: number, unit: LengthUnit): string {
  const suffix = unit === 'in' ? '吋' : 'cm';
  return `${formatRawNum(a, unit)}×${formatRawNum(b, unit)}${suffix}`;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

const AXIS_LABEL: Record<'length' | 'width' | 'height', string> = {
  length: '長度',
  width: '闊度',
  height: '高度',
};

function describeOrientation(
  heightAxis: 'length' | 'width' | 'height',
  widthAxis: 'length' | 'width' | 'height',
  depthAxis: 'length' | 'width' | 'height',
  orientW: number,
  orientD: number,
  orientH: number,
  unit: LengthUnit
): { full: string; short: string } {
  const wStr = formatLength(orientW, unit);
  const dStr = formatLength(orientD, unit);
  const hStr = formatLength(orientH, unit);
  if (heightAxis === 'length') {
    return {
      full: `將傢俬打直企，${AXIS_LABEL[heightAxis]}向上(${wStr}對𨋢門闊、${dStr}入內籠深、${hStr}向上)`,
      short: '打直企',
    };
  }
  if (heightAxis === 'width') {
    return {
      full: `將傢俬側放直企，${AXIS_LABEL[heightAxis]}向上(${wStr}對𨋢門闊、${dStr}入內籠深、${hStr}向上)`,
      short: '側放直企',
    };
  }
  return {
    full: `按原本方向平擺，${AXIS_LABEL[heightAxis]}向上(${wStr}對𨋢門闊、${dStr}入內籠深、${hStr}向上)`,
    short: '正常擺放',
  };
}

function checkPositiveFinite(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_REASONABLE_CM;
}

export function buildFailureLabels(failures: OrientationFailure[], unit: LengthUnit = 'cm'): string[] {
  return failures.map((f) => `${f.fieldLabel}(差${formatLength(f.deficitCm, unit)})`);
}

export function buildShareText(result: FurnitureLiftResult, unit: LengthUnit = 'cm'): string {
  if (
    !result.best ||
    !result.effectiveFurnitureCm ||
    !result.liftCm ||
    !result.doorCm ||
    result.status === 'empty' ||
    result.status === 'invalid'
  ) {
    return '';
  }

  const pkgNote =
    result.packagingAppliedPerSideCm > 0
      ? `連包裝(每邊加${formatLength(result.packagingAppliedPerSideCm, unit)})`
      : '不連包裝';
  const fText = formatUnitTriple(
    result.effectiveFurnitureCm.length,
    result.effectiveFurnitureCm.width,
    result.effectiveFurnitureCm.height,
    unit
  );
  const lText = formatUnitTriple(result.liftCm.width, result.liftCm.depth, result.liftCm.height, unit);
  const dText = formatUnitPair(result.doorCm.width, result.doorCm.height, unit);
  const hText = result.homeDoorCm
    ? `，大門${formatUnitPair(result.homeDoorCm.width, result.homeDoorCm.height, unit)}`
    : '，未填大門尺寸';

  const statusText =
    result.status === 'easy'
      ? '輕鬆入到'
      : result.status === 'tight'
        ? '僅僅入到'
        : '入唔到';

  const orientDesc = describeOrientation(
    result.best.heightAxis,
    result.best.widthAxis,
    result.best.depthAxis,
    result.best.orientW,
    result.best.orientD,
    result.best.orientH,
    unit
  );

  const minMarginText = formatSignedMargin(result.best.minMargin, unit);
  const extraFail =
    result.status === 'fail' && result.best.failures.length > 0
      ? `，卡喺：${buildFailureLabels(result.best.failures, unit).join('、')}`
      : '';

  return `傢俬${fText}(${pkgNote})，𨋢內籠${lText}，𨋢門${dText}${hText}，852kit判斷：${statusText}(${orientDesc.short}，最窄餘裕${minMarginText}${extraFail})。請幫忙確認。`;
}

export function checkFurnitureLift(input: FurnitureLiftInput, displayUnit: LengthUnit = 'cm'): FurnitureLiftResult {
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
  if (required.some((v) => v === null || v === undefined)) {
    return {
      status: 'empty',
      packagingAppliedPerSideCm: 0,
      homeDoorChecked: false,
      homeDoorNote: '',
      allFailureLabels: [],
      shareText: '',
    };
  }

  // NaN / non-finite / zero / negative validation
  if (required.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v <= 0)) {
    return {
      status: 'invalid',
      errorMessage: '所有必填尺寸必須為大於0嘅有效數字。',
      packagingAppliedPerSideCm: 0,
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
      packagingAppliedPerSideCm: 0,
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
      packagingAppliedPerSideCm: 0,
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
        errorMessage: '大門尺寸必須為大於0且不超過10,000cm嘅有效數字。',
        packagingAppliedPerSideCm: 0,
        homeDoorChecked: false,
        homeDoorNote: '',
        allFailureLabels: [],
        shareText: '',
      };
    }
  }

  // Packaging: per side = X cm, so total added to EACH dimension (L, W, H) is 2 * X cm
  let packagingPerSide = 0;
  if (input.includePackaging) {
    if (!Number.isFinite(input.packagingMarginCm) || input.packagingMarginCm < 0 || input.packagingMarginCm > 200) {
      return {
        status: 'invalid',
        errorMessage: '包裝預留必須為0至200cm之間嘅有效數字。',
        packagingAppliedPerSideCm: 0,
        homeDoorChecked: false,
        homeDoorNote: '',
        allFailureLabels: [],
        shareText: '',
      };
    }
    packagingPerSide = input.packagingMarginCm;
  }

  const pkgTotalPerAxis = packagingPerSide * 2;
  const effL = round1(input.furnitureLengthCm! + pkgTotalPerAxis);
  const effW = round1(input.furnitureWidthCm! + pkgTotalPerAxis);
  const effH = round1(input.furnitureHeightCm! + pkgTotalPerAxis);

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

    const failures: OrientationFailure[] = [];
    if (doorWidthMargin < 0) {
      failures.push({ gate: '𨋢門', fieldLabel: '𨋢門闊度', deficitCm: round1(-doorWidthMargin) });
    }
    if (doorHeightMargin < 0) {
      failures.push({ gate: '𨋢門', fieldLabel: '𨋢門高度', deficitCm: round1(-doorHeightMargin) });
    }
    if (liftWidthMargin < 0) {
      failures.push({ gate: '內籠', fieldLabel: '內籠闊度', deficitCm: round1(-liftWidthMargin) });
    }
    if (liftDepthMargin < 0) {
      failures.push({ gate: '內籠', fieldLabel: '內籠深度', deficitCm: round1(-liftDepthMargin) });
    }
    if (liftHeightMargin < 0) {
      failures.push({ gate: '內籠', fieldLabel: '內籠高度', deficitCm: round1(-liftHeightMargin) });
    }
    if (homeDoorWidthMargin !== null && homeDoorWidthMargin < 0) {
      failures.push({ gate: '大門', fieldLabel: '大門闊度', deficitCm: round1(-homeDoorWidthMargin) });
    }
    if (homeDoorHeightMargin !== null && homeDoorHeightMargin < 0) {
      failures.push({ gate: '大門', fieldLabel: '大門高度', deficitCm: round1(-homeDoorHeightMargin) });
    }

    const margins = [doorWidthMargin, doorHeightMargin, liftWidthMargin, liftDepthMargin, liftHeightMargin];
    if (homeDoorWidthMargin !== null) margins.push(homeDoorWidthMargin);
    if (homeDoorHeightMargin !== null) margins.push(homeDoorHeightMargin);
    const minMargin = Math.min(...margins);
    const desc = describeOrientation(heightAxis, widthAxis, depthAxis, orientW, orientD, orientH, displayUnit);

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

  // Always pick single best orientation: largest minMargin among passing (or among all if none pass)
  const passing = evaluated.filter((e) => e.passesAll);
  const best = (passing.length > 0 ? passing : evaluated).sort((a, b) => {
    if (b.minMargin !== a.minMargin) return b.minMargin - a.minMargin;
    if (a.heightAxis === 'height' && b.heightAxis !== 'height') return -1;
    if (b.heightAxis === 'height' && a.heightAxis !== 'height') return 1;
    return 0;
  })[0];

  const homeDoorNote = homeDoorChecked
    ? '已連同大門尺寸一併檢查'
    : '未填大門尺寸，已跳過大門檢查';

  let status: FitStatus;
  let warningText: string | undefined;

  if (best.passesAll) {
    if (best.minMargin > 5) {
      status = 'easy';
    } else {
      status = 'tight';
      warningText = '量度誤差及包裝都可能令傢俬無法進入';
    }
  } else {
    status = 'fail';
  }

  // Strictly only report failures from the selected `best` orientation!
  const allFailureLabels = status === 'fail' ? buildFailureLabels(best.failures, displayUnit) : [];

  const result: FurnitureLiftResult = {
    status,
    effectiveFurnitureCm: { length: effL, width: effW, height: effH },
    packagingAppliedPerSideCm: packagingPerSide,
    liftCm: { width: liftW, depth: liftD, height: liftH },
    doorCm: { width: doorW, height: doorH },
    homeDoorCm: homeDoorChecked ? { width: homeW!, height: homeH! } : null,
    homeDoorChecked,
    homeDoorNote,
    best,
    allFailureLabels,
    shareText: '',
    warningText,
  };
  result.shareText = buildShareText(result, displayUnit);
  return result;
}
