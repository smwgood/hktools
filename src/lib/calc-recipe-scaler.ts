export interface ScaledLineDetail {
  original: string;
  output: string;
  status: 'scaled' | 'seasoning' | 'non-ingredient' | 'unrecognized' | 'empty';
  reason?: string;
}

export interface ScaleRecipeResult {
  valid: boolean;
  error?: string;
  factor: number;
  outputText: string;
  lines: ScaledLineDetail[];
  scaledCount: number;
  unscaledCount: number;
  hasCupUnit: boolean;
  keyLine: string;
  plain: string;
  math: string;
}

const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 0.5,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 0.25,
  '¾': 0.75,
  '⅕': 0.2,
  '⅖': 0.4,
  '⅗': 0.6,
  '⅘': 0.8,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

const UNICODE_FRAC_CLASS = Object.keys(UNICODE_FRACTIONS).join('');

const CN_DIGIT: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  兩: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

// Ordered longest-first so compound units match before single-char units
const KNOWN_UNITS = [
  '湯匙', '茶匙', '大匙', '小匙', '毫升', '公升', '公斤', '千克', '安士',
  'tbsp', 'tsp', 'cups', 'cup', 'ml', 'mL', 'kg', 'lb', 'oz',
  '斤', '兩', '克', '升', '磅', '杯', '碗', '隻', '個', '粒', '片', '瓣',
  '條', '塊', '棵', '包', '罐', '瓶', '根', '枝', '朵', '顆', '份', '滴',
  'g', 'L',
];

const SPOON_CUP_UNITS = new Set([
  '湯匙', '茶匙', '大匙', '小匙', '杯', 'tbsp', 'tsp', 'cup', 'cups',
]);

const WHOLE_PIECE_UNITS = new Set([
  '隻', '個', '片', '瓣', '條', '粒', '棵', '塊', '包', '罐', '瓶', '根', '枝', '朵', '顆', '份',
]);

const KITCHEN_FRACTIONS = [
  { num: 0, den: 1, val: 0 },
  { num: 1, den: 8, val: 0.125 },
  { num: 1, den: 4, val: 0.25 },
  { num: 1, den: 3, val: 1 / 3 },
  { num: 1, den: 2, val: 0.5 },
  { num: 2, den: 3, val: 2 / 3 },
  { num: 3, den: 4, val: 0.75 },
  { num: 1, den: 1, val: 1 },
];

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeRecipeText(text: string): string {
  return text
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, '.')
    .replace(/／/g, '/')
    .replace(/\u3000/g, ' ')
    .replace(/[－—–～~]/g, '-');
}

export function parseChineseNumber(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  if (s === '半') return 0.5;
  if (s === '廿') return 20;
  if (s === '卅') return 30;
  if (s in CN_DIGIT) return CN_DIGIT[s];

  if (s.startsWith('廿') && s.length === 2 && s[1] in CN_DIGIT) {
    return 20 + CN_DIGIT[s[1]];
  }
  if (s.startsWith('卅') && s.length === 2 && s[1] in CN_DIGIT) {
    return 30 + CN_DIGIT[s[1]];
  }

  const tenIdx = s.indexOf('十');
  if (tenIdx !== -1) {
    const left = s.slice(0, tenIdx);
    const right = s.slice(tenIdx + 1);
    const tens = left === '' ? 1 : CN_DIGIT[left];
    const ones = right === '' ? 0 : CN_DIGIT[right];
    if (tens === undefined || ones === undefined) return null;
    return tens * 10 + ones;
  }

  return null;
}

function parseQuantityToken(token: string): number | null {
  const s = normalizeRecipeText(token).trim();
  if (!s) return null;

  // Mixed ASCII fraction: e.g. "1 1/2"
  const mixedAscii = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedAscii) {
    const whole = Number(mixedAscii[1]);
    const num = Number(mixedAscii[2]);
    const den = Number(mixedAscii[3]);
    if (den === 0) return null;
    return whole + num / den;
  }

  // Simple ASCII fraction: e.g. "1/2"
  const simpleAscii = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (simpleAscii) {
    const num = Number(simpleAscii[1]);
    const den = Number(simpleAscii[2]);
    if (den === 0) return null;
    return num / den;
  }

  // Mixed Unicode fraction: e.g. "1½" or "1 ½"
  const mixedUni = s.match(new RegExp(`^(\\d+)\\s*([${UNICODE_FRAC_CLASS}])$`));
  if (mixedUni) {
    const whole = Number(mixedUni[1]);
    const frac = UNICODE_FRACTIONS[mixedUni[2]];
    if (frac !== undefined) return whole + frac;
  }

  // Standalone Unicode fraction: e.g. "½"
  if (s.length === 1 && s in UNICODE_FRACTIONS) {
    return UNICODE_FRACTIONS[s];
  }

  // Arabic integer / decimal
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }

  // Chinese numeral
  return parseChineseNumber(s);
}

function formatCleanDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function formatKitchenFraction(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const roundedInt = Math.round(value);
  if (Math.abs(value - roundedInt) < 1e-4) {
    return String(roundedInt);
  }

  const whole = Math.floor(value);
  const frac = value - whole;

  let best = KITCHEN_FRACTIONS[0];
  let minDiff = Infinity;
  for (const cand of KITCHEN_FRACTIONS) {
    const diff = Math.abs(frac - cand.val);
    if (diff < minDiff) {
      minDiff = diff;
      best = cand;
    }
  }

  const isApprox = minDiff > 0.015;
  if (best.num === 0) {
    if (whole === 0) return '約 1/8';
    return isApprox ? `約 ${whole}` : String(whole);
  }
  if (best.num === best.den) {
    const nextWhole = whole + 1;
    return isApprox ? `約 ${nextWhole}` : String(nextWhole);
  }

  const fracStr = `${best.num}/${best.den}`;
  const combined = whole > 0 ? `${whole} ${fracStr}` : fracStr;
  return isApprox ? `約 ${combined}` : combined;
}

function getJinTaelHint(value: number, unit: string): string {
  if (unit === '斤') {
    if (Math.abs(value - Math.round(value)) < 1e-4) return '';
    const totalTael = Math.round(value * 16 * 10) / 10;
    const wholeJin = Math.floor(totalTael / 16);
    const remTael = Math.round((totalTael - wholeJin * 16) * 10) / 10;
    if (wholeJin > 0 && remTael > 0) return `（${wholeJin} 斤 ${remTael} 兩）`;
    if (wholeJin === 0 && remTael > 0) return `（${remTael} 兩）`;
    return '';
  }

  if (unit === '兩' && value >= 8) {
    if (value >= 16) {
      const wholeJin = Math.floor(value / 16);
      const remTael = Math.round((value - wholeJin * 16) * 10) / 10;
      if (remTael === 0) return `（${wholeJin} 斤）`;
      return `（${wholeJin} 斤 ${remTael} 兩）`;
    }
    const jin = Math.round((value / 16) * 100) / 100;
    return `（${jin} 斤）`;
  }

  return '';
}

function getWholePieceHint(value: number, unit: string): string {
  if (!WHOLE_PIECE_UNITS.has(unit)) return '';
  if (Math.abs(value - Math.round(value)) < 1e-4) return '';
  if (value < 0.5) return `（約半${unit}）`;
  return `（約 ${Math.round(value)} ${unit}）`;
}

function formatQtyForUnit(value: number, unit: string): string {
  const lowerUnit = unit.toLowerCase();
  if (SPOON_CUP_UNITS.has(unit) || SPOON_CUP_UNITS.has(lowerUnit)) {
    return formatKitchenFraction(value);
  }
  return formatCleanDecimal(value);
}

function buildUnitHint(maxVal: number, unit: string): string {
  const jinHint = getJinTaelHint(maxVal, unit);
  if (jinHint) return jinHint;
  const pieceHint = getWholePieceHint(maxVal, unit);
  if (pieceHint) return pieceHint;
  return '';
}

const UNIT_PATTERN = KNOWN_UNITS.map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const CN_NUM_PATTERN = '(?:[廿卅][一二三四五六七八九]?|[一二兩两三四五六七八九]?十[一二三四五六七八九]?|[半零一二兩两三四五六七八九])';
const ARABIC_QTY_PATTERN = `(?:\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d+\\s*[${UNICODE_FRAC_CLASS}]|[${UNICODE_FRAC_CLASS}]|\\d+(?:\\.\\d+)?)`;
const ANY_QTY_PATTERN = `(?:${ARABIC_QTY_PATTERN}|${CN_NUM_PATTERN})`;

// 1) Range with required unit: "2-3 杯", "2至3杯", "6-8隻", "兩至三湯匙", "1/2-1 茶匙"
const RANGE_UNIT_RE = new RegExp(
  `(${ANY_QTY_PATTERN})\\s*([-至])\\s*(${ANY_QTY_PATTERN})\\s*(${UNIT_PATTERN})`,
  'i'
);

// 2) Single quantity with required unit + optional trailing "半": "半斤", "1 湯匙半", "1 1/2 杯", "兩湯匙", "一隻雞蛋"
const SINGLE_UNIT_RE = new RegExp(
  `(${ANY_QTY_PATTERN})(\\s*)(${UNIT_PATTERN})(半)?`,
  'i'
);

// 3) Fallback: Arabic / fraction number without known unit (e.g. "雞蛋 2", "牛排 1")
const BARE_ARABIC_RE = new RegExp(`(${ARABIC_QTY_PATTERN})`);

const TEMP_RE = /(?:\d|[零一二兩两三四五六七八九十半])+\s*(?:°\s*[CF]|℃|度(?!數))/i;
const TIME_RE = /(?:\d|[零一二兩两三四五六七八九十半])+\s*(?:分鐘|小時|鐘頭|秒鐘|秒|hrs?|hours?|mins?|minutes?|secs?)/i;
const LEN_RE = /(?:\d|[零一二兩两三四五六七八九十半])+\s*(?:厘米|公分|毫米|公尺|cm|mm|inch|吋|寸)/i;
const SEASONING_RE = /(?:少許|適量|若干|隨意|按口味)/;

function detectNonIngredientReasons(normLine: string): string[] {
  const reasons: string[] = [];
  if (TEMP_RE.test(normLine)) reasons.push('溫度');
  if (TIME_RE.test(normLine)) reasons.push('時間');
  if (LEN_RE.test(normLine)) reasons.push('長度');
  return reasons;
}

function classifyAndScaleLine(rawLine: string, factor: number): { detail: ScaledLineDetail; hasCup: boolean } {
  const trimmed = rawLine.trim();
  if (!trimmed) {
    return {
      detail: { original: rawLine, output: rawLine, status: 'empty' },
      hasCup: false,
    };
  }

  const norm = normalizeRecipeText(trimmed);

  // 1) Non-ingredient check: temperature, time, length MUST NOT be scaled
  const nonIngReasons = detectNonIngredientReasons(norm);
  if (nonIngReasons.length > 0) {
    const reason = `含${nonIngReasons.join('/')}，疑似步驟`;
    return {
      detail: {
        original: trimmed,
        output: `${trimmed} 【未換算：含${nonIngReasons.join('/')}】`,
        status: 'non-ingredient',
        reason,
      },
      hasCup: false,
    };
  }

  // 2) Try range match with unit
  const rangeMatch = norm.match(RANGE_UNIT_RE);
  if (rangeMatch && rangeMatch.index !== undefined) {
    const [full, q1Raw, sep, q2Raw, unit] = rangeMatch;
    const v1 = parseQuantityToken(q1Raw);
    const v2 = parseQuantityToken(q2Raw);
    if (v1 !== null && v2 !== null) {
      const s1 = v1 * factor;
      const s2 = v2 * factor;
      const f1 = formatQtyForUnit(s1, unit);
      const f2 = formatQtyForUnit(s2, unit);
      const spaceBeforeUnit = /\s/.test(full.slice(full.indexOf(q2Raw) + q2Raw.length, full.length - unit.length)) ? ' ' : '';
      const hint = buildUnitHint(s2, unit);
      const replacement = `${f1}${sep}${f2}${spaceBeforeUnit}${unit}${hint}`;
      const output = norm.slice(0, rangeMatch.index) + replacement + norm.slice(rangeMatch.index + full.length);
      return {
        detail: { original: trimmed, output, status: 'scaled' },
        hasCup: unit === '杯' || unit.toLowerCase() === 'cup' || unit.toLowerCase() === 'cups',
      };
    }
  }

  // 3) Try single quantity with unit (including Chinese numerals & trailing 半)
  const singleMatch = norm.match(SINGLE_UNIT_RE);
  if (singleMatch && singleMatch.index !== undefined) {
    const [full, qRaw, space, unit, trailingHalf] = singleMatch;
    const baseVal = parseQuantityToken(qRaw);
    if (baseVal !== null) {
      const origVal = trailingHalf ? baseVal + 0.5 : baseVal;
      const scaledVal = origVal * factor;
      const fmtVal = formatQtyForUnit(scaledVal, unit);
      const hint = buildUnitHint(scaledVal, unit);
      // Use a clean space between Arabic number and unit unless original had Chinese numeral directly glued to non-spaced unit
      const sep = space || (unit.match(/^[a-zA-Z]/) ? ' ' : '');
      const replacement = `${fmtVal}${sep}${unit}${hint}`;
      const output = norm.slice(0, singleMatch.index) + replacement + norm.slice(singleMatch.index + full.length);
      return {
        detail: { original: trimmed, output, status: 'scaled' },
        hasCup: unit === '杯' || unit.toLowerCase() === 'cup' || unit.toLowerCase() === 'cups',
      };
    }
  }

  // 4) Seasoning check (少許、適量 etc.)
  if (SEASONING_RE.test(norm)) {
    return {
      detail: {
        original: trimmed,
        output: `${trimmed} 【少許／適量未換算，請試味】`,
        status: 'seasoning',
        reason: '少許／適量未換算，請試味',
      },
      hasCup: false,
    };
  }

  // 5) Fallback: bare Arabic/fraction quantity without known unit
  const bareMatch = norm.match(BARE_ARABIC_RE);
  if (bareMatch && bareMatch.index !== undefined) {
    const [full, qRaw] = bareMatch;
    const val = parseQuantityToken(qRaw);
    if (val !== null) {
      const replacement = formatCleanDecimal(val * factor);
      const output = norm.slice(0, bareMatch.index) + replacement + norm.slice(bareMatch.index + full.length);
      return {
        detail: { original: trimmed, output, status: 'scaled' },
        hasCup: false,
      };
    }
  }

  // 6) Unrecognized line — NEVER silently pass through
  return {
    detail: {
      original: trimmed,
      output: `${trimmed} 【未換算】`,
      status: 'unrecognized',
      reason: '識別唔到數量或單位',
    },
    hasCup: false,
  };
}

export function scaleRecipe(
  ingredientsText: string,
  originalServings: number,
  targetServings: number
): ScaleRecipeResult {
  if (
    !Number.isFinite(originalServings) ||
    !Number.isFinite(targetServings) ||
    originalServings <= 0 ||
    targetServings <= 0
  ) {
    return {
      valid: false,
      error: '請輸入大於0嘅原本人份同目標人份',
      factor: 0,
      outputText: '',
      lines: [],
      scaledCount: 0,
      unscaledCount: 0,
      hasCupUnit: false,
      keyLine: '—',
      plain: '—',
      math: '—',
    };
  }

  const rawLines = (ingredientsText || '').split(/\r?\n/);
  const factorRaw = targetServings / originalServings;
  const factor = Math.round(factorRaw * 1000) / 1000;

  const lines: ScaledLineDetail[] = [];
  let scaledCount = 0;
  let unscaledCount = 0;
  let hasCupUnit = false;

  for (const line of rawLines) {
    const { detail, hasCup } = classifyAndScaleLine(line, factorRaw);
    lines.push(detail);
    if (detail.status === 'scaled') scaledCount++;
    else if (detail.status !== 'empty') unscaledCount++;
    if (hasCup) hasCupUnit = true;
  }

  const outputText = lines.map((l) => l.output).join('\n');

  const keyLine = `關鍵一步：目標${formatCleanDecimal(targetServings)}人份÷原${formatCleanDecimal(originalServings)}人份=縮放倍率×${factor}。`;

  const nonEmptyLines = lines.filter((l) => l.status !== 'empty');
  const plainLines = nonEmptyLines.map((l) => {
    if (l.status === 'scaled') return `• ${l.original} → ${l.output}`;
    return `• ${l.original} → 未換算（${l.reason || '無法識別'}）`;
  });
  const plain = plainLines.length > 0
    ? plainLines.join('\n')
    : '請喺下面貼上材料清單，呢度會逐行顯示原→新對照。';

  const math = [
    `已知條件：原人份=${formatCleanDecimal(originalServings)}、目標人份=${formatCleanDecimal(targetServings)}`,
    `公式：倍率=目標人份÷原人份；新份量=原份量×倍率`,
    `代入數字：倍率=${formatCleanDecimal(targetServings)}÷${formatCleanDecimal(originalServings)}`,
    `逐步運算：倍率=${factor}倍(已換算${scaledCount}行，未換算${unscaledCount}行)`,
    `答案：所有可識別材料×${factor}`,
  ].join('\n');

  return {
    valid: true,
    factor,
    outputText,
    lines,
    scaledCount,
    unscaledCount,
    hasCupUnit,
    keyLine,
    plain,
    math,
  };
}
