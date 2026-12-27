/**
 * 「數日子唔好數錯：幾多日、幾多晚？」純前端計算核心
 * 支援 5 種情境：days(預設)、clothes、queue、cut、fence
 * 支援 4 種兩端規則：both、one、none、loop(圍圈)
 * 日期運算全用本地年月日(Date.UTC 僅作整日差值，唔受時區/DST影響)
 */
import { buildResultShareText } from './share';

export type IntervalMode = 'days' | 'clothes' | 'queue' | 'cut' | 'fence';
export type EndpointRule = 'both' | 'one' | 'none' | 'loop';
export type LengthUnit = 'm' | 'cm' | 'ft';

export const MODE_ORDER: IntervalMode[] = ['days', 'clothes', 'queue', 'cut', 'fence'];

export const MODE_LABELS: Record<IntervalMode, string> = {
  days: '數日子',
  clothes: '晾衫',
  queue: '排隊',
  cut: '切嘢剪段',
  fence: '圍欄欄杆',
};

export const UNIT_TO_CM: Record<LengthUnit, number> = {
  cm: 1,
  m: 100,
  ft: 30.48,
};

export const UNIT_LABELS: Record<LengthUnit, string> = {
  cm: '厘米(cm)',
  m: '米(m)',
  ft: '呎(ft)',
};

export const UNIT_SHORT: Record<LengthUnit, string> = {
  cm: 'cm',
  m: 'm',
  ft: '呎',
};

export interface DaysInput {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  rule: Exclude<EndpointRule, 'loop'>;
}

export interface LengthInput {
  mode: Exclude<IntervalMode, 'days'>;
  total: number;
  step: number;
  unit: LengthUnit;
  rule: EndpointRule;
}

export interface DiagramModel {
  isLoop: boolean;
  isDays: boolean;
  dots: string[]; // e.g. ['●','●','●'] or ['1號','2號','3號']
  segments: number;
  truncated: boolean;
  hiddenDots: number;
  unitLabel: string;
  endpointName: string;
  intervalName: string;
}

export interface IntervalCalcResult {
  valid: boolean;
  error?: string;
  mode: IntervalMode;
  rule: EndpointRule;
  heroValue: string;
  heroLabel: string;
  subline: string;
  intervals: number;
  endpoints: number;
  remainder?: number;
  unitShort?: string;
  diagram?: DiagramModel;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareText: string;
}

const SLUG = 'tree-planting-intervals';
const TOOL_TITLE = '數日子唔好數錯：幾多日、幾多晚？';

export function convertLengthUnit(value: number, from: LengthUnit, to: LengthUnit): number {
  if (!Number.isFinite(value) || from === to) return value;
  const cm = value * UNIT_TO_CM[from];
  return cm / UNIT_TO_CM[to];
}

export function roundClean(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

export function formatClean(n: number, decimals = 2): string {
  const r = roundClean(n, decimals);
  if (Math.abs(r - Math.round(r)) < 1e-9) return String(Math.round(r));
  return String(r);
}

/** 嚴格解析 YYYY-MM-DD 為本地年月日(驗證閏年與實際日曆存在) */
export function parseLocalDateParts(str: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((str || '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) {
    return null;
  }
  return { y, m, d };
}

export function formatLocalDateShort(p: { y: number; m: number; d: number }): string {
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** 以 UTC 日數差計算兩個本地日期相隔日數(避免 DST/時區差一日) */
export function diffLocalCalendarDays(startStr: string, endStr: string): number | null {
  const a = parseLocalDateParts(startStr);
  const b = parseLocalDateParts(endStr);
  if (!a || !b) return null;
  const msA = Date.UTC(a.y, a.m - 1, a.d);
  const msB = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((msB - msA) / 86_400_000);
}

/** 按間隔數與兩端規則計端點數 */
export function countEndpointsFromIntervals(intervals: number, rule: EndpointRule): number {
  const k = Math.max(0, Math.floor(intervals));
  if (rule === 'both') return k + 1;
  if (rule === 'one' || rule === 'loop') return k;
  return Math.max(0, k - 1);
}

function buildRuleLabel(mode: IntervalMode, rule: EndpointRule): string {
  if (mode === 'days') {
    if (rule === 'both') return '連頭連尾';
    if (rule === 'one') return '只計一端';
    return '唔連頭尾';
  }
  if (rule === 'both') return '兩端都計';
  if (rule === 'one') return '只計一端';
  if (rule === 'loop') return '圍圈';
  return '兩端都唔計';
}

function buildRuleFormulaDesc(rule: EndpointRule): string {
  if (rule === 'both') return '端點數 = 間隔數 + 1';
  if (rule === 'one') return '端點數 = 間隔數';
  if (rule === 'loop') return '圍圈端點數 = 間隔數';
  return '端點數 = max(0, 間隔數 − 1)';
}

function buildDiagram(
  mode: IntervalMode,
  rule: EndpointRule,
  endpoints: number,
  intervals: number,
  startDate?: { y: number; m: number; d: number }
): DiagramModel {
  const isLoop = rule === 'loop';
  const isDays = mode === 'days';
  const maxShow = 6;
  const totalDots = Math.max(0, endpoints);
  const truncated = totalDots > maxShow;
  const shownCount = truncated ? maxShow : totalDots;

  const dots: string[] = [];
  if (isDays && startDate) {
    const baseMs = Date.UTC(startDate.y, startDate.m - 1, startDate.d);
    const offset = rule === 'none' ? 1 : 0;
    for (let i = 0; i < shownCount; i++) {
      const idx = truncated && i === shownCount - 1 ? totalDots - 1 : i;
      const dt = new Date(baseMs + (idx + offset) * 86_400_000);
      dots.push(`${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`);
    }
  } else {
    for (let i = 0; i < shownCount; i++) {
      dots.push(mode === 'cut' ? '✂' : '●');
    }
  }

  const endpointMap: Record<IntervalMode, string> = {
    days: '日子',
    clothes: '衣夾',
    queue: '企位/人',
    cut: '刀口',
    fence: '支柱',
  };
  const intervalMap: Record<IntervalMode, string> = {
    days: '晚數',
    clothes: '衫位',
    queue: '間距',
    cut: '段數',
    fence: '格數',
  };

  return {
    isLoop,
    isDays,
    dots,
    segments: intervals,
    truncated,
    hiddenDots: Math.max(0, totalDots - maxShow),
    unitLabel: isDays ? '日/晚' : '',
    endpointName: endpointMap[mode],
    intervalName: intervalMap[mode],
  };
}

export function calcDaysInterval(input: DaysInput): IntervalCalcResult {
  const start = parseLocalDateParts(input.startDate);
  const end = parseLocalDateParts(input.endDate);
  if (!start || !end) {
    return {
      valid: false,
      error: '請選擇有效嘅開始同結束日期',
      mode: 'days',
      rule: input.rule,
      heroValue: '—',
      heroLabel: '輸入有誤',
      subline: '請選擇有效嘅開始同結束日期',
      intervals: 0,
      endpoints: 0,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareText: '',
    };
  }

  const nights = diffLocalCalendarDays(input.startDate, input.endDate)!;
  if (nights < 0) {
    return {
      valid: false,
      error: '結束日期唔可以早過開始日期',
      mode: 'days',
      rule: input.rule,
      heroValue: '—',
      heroLabel: '日期次序有誤',
      subline: '結束日期唔可以早過開始日期',
      intervals: 0,
      endpoints: 0,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareText: '',
    };
  }

  const days = countEndpointsFromIntervals(nights, input.rule);
  const ruleLabel = buildRuleLabel('days', input.rule);
  const sText = formatLocalDateShort(start);
  const eText = formatLocalDateShort(end);
  const leapNote =
    (isLeapYear(start.y) && start.m <= 2) || (isLeapYear(end.y) && end.m >= 2)
      ? `(含閏年判斷：${start.y === end.y ? `${start.y}年` : `${start.y}–${end.y}年`}2月29日已正確處理)`
      : '';

  const heroValue = `${days}日・${nights}晚`;
  const subline = `${sText}至${eText}｜${ruleLabel}計法：日子係端點，晚數係間隔`;
  const keyLine = `相隔${nights}晚(間隔)，${ruleLabel}即${days}日(端點)。`;
  const plain =
    `由${sText}到${eText}，中間相隔${nights}晚。\n` +
    `記住口訣：「日子係端點，晚數係間隔」。\n` +
    `今次揀「${ruleLabel}」，所以日子=${days}日${nights === 0 ? '(同日進出)' : ''}。${leapNote}`;
  const math =
    `已知條件：開始日期=${sText}、結束日期=${eText}、規則=${ruleLabel}\n` +
    `公式：間隔(晚數)=結束−開始；${buildRuleFormulaDesc(input.rule)}\n` +
    `代入：晚數=${nights}\n` +
    `運算：日數=${input.rule === 'both' ? `${nights}+1` : input.rule === 'one' ? `${nights}` : `max(0, ${nights}−1)`}=${days}\n` +
    `答案：${days}日、${nights}晚`;

  const copyText = `【數日子結果】\n${sText}至${eText}(${ruleLabel})\n${days}日・${nights}晚`;
  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `${sText}至${eText}(${ruleLabel})：${days}日・${nights}晚`,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    mode: 'days',
    rule: input.rule,
    heroValue,
    heroLabel: `數日子(${ruleLabel})`,
    subline,
    intervals: nights,
    endpoints: days,
    diagram: buildDiagram('days', input.rule, days, nights, start),
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}

export function calcLengthInterval(input: LengthInput): IntervalCalcResult {
  const { mode, total, step, unit, rule } = input;
  const u = UNIT_SHORT[unit];

  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(step) || step <= 0) {
    return {
      valid: false,
      error: '請輸入大於0嘅總長度同間距',
      mode,
      rule,
      heroValue: '—',
      heroLabel: '輸入有誤',
      subline: '總長度同間距必須大於0',
      intervals: 0,
      endpoints: 0,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareText: '',
    };
  }

  if (step > total) {
    return {
      valid: false,
      error: '每格間距唔可以大於總長度',
      mode,
      rule,
      heroValue: '—',
      heroLabel: '輸入有誤',
      subline: '間距大於總長度，無法劃分完整間隔',
      intervals: 0,
      endpoints: 0,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareText: '',
    };
  }

  // Canonical integer-safe arithmetic in cm to avoid floating-point drift (e.g. 0.3/0.1)
  const totalCm = total * UNIT_TO_CM[unit];
  const stepCm = step * UNIT_TO_CM[unit];
  const rawIntervals = totalCm / stepCm;
  const fullIntervals = Math.floor(rawIntervals + 1e-9);
  const remCm = Math.max(0, totalCm - fullIntervals * stepCm);
  const remInUnit = roundClean(remCm / UNIT_TO_CM[unit], 2);
  const hasRemainder = remCm / stepCm > 1e-6 && remInUnit > 0;

  const endpoints = countEndpointsFromIntervals(fullIntervals, rule);
  const ruleLabel = buildRuleLabel(mode, rule);
  const tStr = formatClean(total);
  const sStr = formatClean(step);
  const remStr = formatClean(remInUnit);

  let heroValue = '';
  let heroLabel = '';
  let subline = '';
  let keyLine = '';
  let plain = '';

  if (mode === 'clothes') {
    const pieces = fullIntervals;
    const clips = endpoints;
    heroValue = `${pieces}件・${clips}個夾`;
    heroLabel = `晾衫(${ruleLabel})`;
    subline = hasRemainder
      ? `繩長${tStr}${u}、每件${sStr}${u}｜尾段剩${remStr}${u}(最後一格窄啲，未計入完整件數)`
      : `繩長${tStr}${u}、每件${sStr}${u}｜啱啱好分到${pieces}個衫位`;
    keyLine = `先數間隔得${pieces}件衫，${ruleLabel}要${clips}個衣夾。`;
    plain =
      `晾衫繩長${tStr}${u}，每件衫佔${sStr}${u}，完整間隔有${pieces}個(即晾到${pieces}件衫)。\n` +
      `按「${ruleLabel}」計，需要${clips}個衣夾。` +
      (hasRemainder ? `\n尾段剩餘${remStr}${u}，唔夠再放一件標準闊度嘅衫。` : '');
  } else if (mode === 'queue') {
    heroValue = `${endpoints}人`;
    heroLabel = `排隊(${ruleLabel})`;
    subline = hasRemainder
      ? `隊長${tStr}${u}、每人相距${sStr}${u}｜共有${fullIntervals}個完整間距，尾段剩${remStr}${u}`
      : `隊長${tStr}${u}、每人相距${sStr}${u}｜共${fullIntervals}個間距`;
    keyLine = `先數間距得${fullIntervals}格，${ruleLabel}企到${endpoints}人。`;
    plain =
      `排隊總長${tStr}${u}，每人相隔${sStr}${u}，有${fullIntervals}個完整間距。\n` +
      `按「${ruleLabel}」計，企到${endpoints}人。` +
      (hasRemainder ? `\n尾段仲剩${remStr}${u}，唔夠完整一個間距。` : '');
  } else if (mode === 'cut') {
    // 切嘢剪段：完整段數 = fullIntervals；直線剪開刀數 = max(0, fullIntervals - 1)；圍圈剪開刀數 = fullIntervals
    const pieces = fullIntervals;
    const cuts = rule === 'loop' ? fullIntervals : Math.max(0, fullIntervals - 1);
    heroValue = hasRemainder ? `剪${cuts}刀・${pieces}完整段+尾段` : `剪${cuts}刀・出${pieces}段`;
    heroLabel = `切嘢剪段(${ruleLabel})`;
    subline = hasRemainder
      ? `總長${tStr}${u}、每段${sStr}${u}｜尾段剩${remStr}${u}(最後一段窄啲)`
      : `總長${tStr}${u}、每段${sStr}${u}｜啱啱好切出${pieces}段`;
    keyLine = `切出${pieces}段，${rule === 'loop' ? '圍圈' : '直線'}只需要剪${cuts}刀。`;
    plain =
      `總長${tStr}${u}，每段${sStr}${u}，可以分到${pieces}段完整長度。\n` +
      (rule === 'loop'
        ? `圍圈切(例如冬甩/圓形蛋糕)剪開每一格都要一刀，所以要剪${cuts}刀。`
        : `直線切(例如腸粉/剪繩)刀口喺段同段中間，所以係段數減一：剪${cuts}刀。`) +
      (hasRemainder ? `\n尾段剩餘${remStr}${u}，會比其他段窄啲。` : '');
  } else {
    heroValue = `${endpoints}支柱`;
    heroLabel = `圍欄欄杆(${ruleLabel})`;
    subline = hasRemainder
      ? `總長${tStr}${u}、柱距${sStr}${u}｜有${fullIntervals}格，尾段剩${remStr}${u}(最後一格窄啲)`
      : `總長${tStr}${u}、柱距${sStr}${u}｜共${fullIntervals}格`;
    keyLine = `先數格數得${fullIntervals}格，${ruleLabel}要${endpoints}支柱。`;
    plain =
      `圍欄總長${tStr}${u}，每支柱相距${sStr}${u}，共有${fullIntervals}格。\n` +
      `按「${ruleLabel}」計，需要${endpoints}支柱。` +
      (hasRemainder ? `\n尾段剩${remStr}${u}，最後一格會窄過標準柱距。` : '');
  }

  const math =
    `已知條件：總長=${tStr}${u}、間距=${sStr}${u}、規則=${ruleLabel}\n` +
    `公式：完整間隔數=floor(總長÷間距)；${buildRuleFormulaDesc(rule)}\n` +
    `代入：間隔數=floor(${tStr}÷${sStr})=${fullIntervals}` +
    (hasRemainder ? `(餘數=${remStr}${u})` : `(無餘數)`) +
    `\n運算：${mode === 'cut' ? (rule === 'loop' ? `刀數=${fullIntervals}` : `刀數=${fullIntervals}−1=${Math.max(0, fullIntervals - 1)}`) : `端點數=${rule === 'both' ? `${fullIntervals}+1` : rule === 'one' || rule === 'loop' ? `${fullIntervals}` : `max(0, ${fullIntervals}−1)`}=${endpoints}`}\n` +
    `答案：${heroValue}`;

  const copyText = `【${MODE_LABELS[mode]}結果】\n總長${tStr}${u}、間距${sStr}${u}(${ruleLabel})\n${heroValue}`;
  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `${MODE_LABELS[mode]}(${ruleLabel})｜總長${tStr}${u}、間距${sStr}${u}：${heroValue}`,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    mode,
    rule,
    heroValue,
    heroLabel,
    subline,
    intervals: fullIntervals,
    endpoints,
    remainder: hasRemainder ? remInUnit : 0,
    unitShort: u,
    diagram: buildDiagram(mode, rule, endpoints, fullIntervals),
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}
