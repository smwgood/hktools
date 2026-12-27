/**
 * 「數日子唔好數錯：幾多日、幾多晚？」純前端計算核心
 * 支援 5 種情境：days(預設)、clothes、queue、cut、fence
 * 數日子內設 3 種模式：days-nights(預設)、days-only、between-only
 * 支援 4 種兩點規則：both、one、none、loop(圍圈)
 * 日期顯示統一英式 D/M/YYYY 及 D/M；計算全用本地年月日(唔受時區/DST影響)
 */
import { buildResultShareText } from './share';

export type IntervalMode = 'days' | 'clothes' | 'queue' | 'cut' | 'fence';
export type DaysSubMode = 'days-nights' | 'days-only' | 'between-only';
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

export const DAYS_SUB_LABELS: Record<DaysSubMode, string> = {
  'days-nights': '日＋晚',
  'days-only': '只有日',
  'between-only': '中間幾多日',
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
  startDate: string; // YYYY-MM-DD (from <input type="date">)
  endDate: string; // YYYY-MM-DD
  subMode?: DaysSubMode;
  rule?: Exclude<EndpointRule, 'loop'>;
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
  isCut?: boolean;
  cutCount?: number;
  dots: string[]; // e.g. ['●','●','●'] or ['1/12','2/12','3/12']
  segments: number;
  truncated: boolean;
  hiddenDots: number;
  unitLabel: string;
  endpointName: string;
  intervalName: string;
  emptyText?: string;
}

export interface IntervalCalcResult {
  valid: boolean;
  error?: string;
  mode: IntervalMode;
  daysSubMode?: DaysSubMode;
  rule: EndpointRule;
  heroValue: string;
  heroLabel: string;
  subline: string;
  intervals: number;
  endpoints: number;
  cuts?: number;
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

/** 英式完整日期：D/M/YYYY（例如 1/12/2026） */
export function formatLocalDateShort(p: { y: number; m: number; d: number }): string {
  return `${p.d}/${p.m}/${p.y}`;
}

/** 英式簡短日期：D/M（例如 1/12） */
export function formatLocalDayMonth(p: { m: number; d: number }): string {
  return `${p.d}/${p.m}`;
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

/** 按間隔數與兩點規則計端點數 */
export function countEndpointsFromIntervals(intervals: number, rule: EndpointRule): number {
  const k = Math.max(0, Math.floor(intervals));
  if (rule === 'both') return k + 1;
  if (rule === 'one' || rule === 'loop') return k;
  return Math.max(0, k - 1);
}

function buildRuleLabel(mode: IntervalMode, rule: EndpointRule): string {
  if (mode === 'days') {
    if (rule === 'both') return '連頭連尾';
    if (rule === 'one') return '只計一點';
    return '唔連頭尾';
  }
  if (rule === 'both') return '兩點都計';
  if (rule === 'one') return '只計一點';
  if (rule === 'loop') return '圍圈';
  return '兩點都唔計';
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
  startDate?: { y: number; m: number; d: number },
  cuts?: number,
  emptyText?: string,
  daysSubMode?: DaysSubMode
): DiagramModel {
  const isLoop = rule === 'loop';
  const isDays = mode === 'days';
  const isCut = mode === 'cut';

  if (isCut) {
    const segCount = Math.max(0, intervals);
    const actualCuts = cuts ?? (isLoop ? segCount : Math.max(0, segCount - 1));
    const maxShowSegs = 6;
    const truncated = segCount > maxShowSegs;
    const shownSegs = truncated ? maxShowSegs : segCount;
    return {
      isLoop,
      isDays: false,
      isCut: true,
      cutCount: actualCuts,
      dots: Array.from({ length: shownSegs }, (_, i) => `段${i + 1}`),
      segments: segCount,
      truncated,
      hiddenDots: Math.max(0, segCount - maxShowSegs),
      unitLabel: '刀/段',
      endpointName: '刀數',
      intervalName: '段數',
    };
  }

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
      dots.push(`${dt.getUTCDate()}/${dt.getUTCMonth() + 1}`);
    }
  } else {
    for (let i = 0; i < shownCount; i++) {
      dots.push('●');
    }
  }

  const endpointMap: Record<IntervalMode, string> = {
    days: '日子',
    clothes: '衣夾',
    queue: '企位/人',
    cut: '刀數',
    fence: '支柱',
  };
  const intervalMap: Record<IntervalMode, string> = {
    days: daysSubMode === 'days-only' ? '間隔' : '晚數',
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
    unitLabel: isDays ? (daysSubMode === 'days-only' ? '日' : '日/晚') : '',
    endpointName: endpointMap[mode],
    intervalName: intervalMap[mode],
    emptyText,
  };
}

export function calcDaysInterval(input: DaysInput): IntervalCalcResult {
  const subMode: DaysSubMode = input.subMode ?? 'days-nights';
  const effectiveRule: Exclude<EndpointRule, 'loop'> =
    subMode === 'between-only'
      ? 'none'
      : subMode === 'days-only'
        ? 'both'
        : (input.rule ?? 'both');

  const start = parseLocalDateParts(input.startDate);
  const end = parseLocalDateParts(input.endDate);
  if (!start || !end) {
    return {
      valid: false,
      error: '請選擇有效嘅開始同結束日期',
      mode: 'days',
      daysSubMode: subMode,
      rule: effectiveRule,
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
      daysSubMode: subMode,
      rule: effectiveRule,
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

  const days = countEndpointsFromIntervals(nights, effectiveRule);
  const sText = formatLocalDateShort(start);
  const eText = formatLocalDateShort(end);
  const leapNote =
    (isLeapYear(start.y) && start.m <= 2) || (isLeapYear(end.y) && end.m >= 2)
      ? `(含閏年判斷：${start.y === end.y ? `${start.y}年` : `${start.y}–${end.y}年`}2月29日已正確處理)`
      : '';

  let heroValue = '';
  let heroLabel = '';
  let subline = '';
  let keyLine = '';
  let plain = '';
  let math = '';
  let copyText = '';
  let shareResultText = '';
  let emptyText: string | undefined;

  if (subMode === 'days-only') {
    heroValue = `${days}日`;
    heroLabel = '數日子(只有日・連頭連尾)';
    subline = `${sText}至${eText}｜連頭連尾共${days}日`;
    keyLine = `由${sText}到${eText}，連頭連尾一共${days}日。`;
    plain =
      `由${sText}到${eText}，中間相隔${nights}日步距。\n` +
      `連頭連尾將頭尾兩日都計入去，所以總共係${days}日(例如請假星期一到星期五=5日)。${leapNote}`;
    math =
      `已知條件：開始日期=${sText}、結束日期=${eText}、模式=只有日(連頭連尾)\n` +
      `公式：間隔=結束−開始；日數=間隔+1\n` +
      `代入：間隔=${nights}\n` +
      `運算：日數=${nights}+1=${days}\n` +
      `答案：${days}日`;
    copyText = `【數日子・只有日】\n${sText}至${eText}(連頭連尾)\n${days}日`;
    shareResultText = `${sText}至${eText}(連頭連尾)：${days}日`;
  } else if (subMode === 'between-only') {
    const betweenList: string[] = [];
    if (days > 0 && days <= 5) {
      const baseMs = Date.UTC(start.y, start.m - 1, start.d);
      for (let i = 1; i <= days; i++) {
        const dt = new Date(baseMs + i * 86_400_000);
        betweenList.push(`${dt.getUTCDate()}/${dt.getUTCMonth() + 1}`);
      }
    }
    const listText = betweenList.length > 0 ? `(${betweenList.join('、')})` : '';
    heroValue = `${days}日`;
    heroLabel = '數日子(中間幾多日・唔連頭尾)';
    subline =
      days === 0
        ? `${sText}至${eText}｜${nights <= 1 ? '相鄰或同一日，' : ''}中間無隔住其他日子(0日)`
        : `${sText}至${eText}｜唔連頭尾，中間有${days}日${listText}`;
    keyLine =
      days === 0
        ? `${sText}同${eText}中間隔咗0日。`
        : `${sText}同${eText}唔連頭尾，中間有${days}日${listText}。`;
    plain =
      `由${sText}到${eText}，相隔${nights}格。\n` +
      `揀咗「中間幾多日」(唔連頭尾)，頭尾兩日都唔計：${nights}−1=${days}日${listText}。` +
      (days === 0 ? `\n兩個日子相鄰或相同，中間係0日。` : '') +
      leapNote;
    math =
      `已知條件：開始日期=${sText}、結束日期=${eText}、模式=中間幾多日(唔連頭尾)\n` +
      `公式：間隔=結束−開始；中間日數=max(0, 間隔−1)\n` +
      `代入：間隔=${nights}\n` +
      `運算：中間日數=max(0, ${nights}−1)=${days}\n` +
      `答案：${days}日`;
    copyText = `【數日子・中間幾多日】\n${sText}至${eText}(唔連頭尾)\n中間${days}日${listText}`;
    shareResultText = `${sText}至${eText}(中間幾多日)：${days}日${listText}`;
    if (days === 0) emptyText = '頭尾之間無其他日子(0日)';
  } else {
    const ruleLabel = buildRuleLabel('days', effectiveRule);
    heroValue = `${days}日・${nights}晚`;
    heroLabel = `數日子(${ruleLabel})`;
    subline = `${sText}至${eText}｜${ruleLabel}計法：日子係端點，晚數係間隔`;
    keyLine = `相隔${nights}晚(間隔)，${ruleLabel}即${days}日(端點)。`;
    plain =
      `由${sText}到${eText}，中間相隔${nights}晚。\n` +
      `記住口訣：「日子係端點，晚數係間隔」。\n` +
      `今次揀「${ruleLabel}」，所以日子=${days}日${nights === 0 ? '(同日進出)' : ''}。${leapNote}`;
    math =
      `已知條件：開始日期=${sText}、結束日期=${eText}、模式=日＋晚(${ruleLabel})\n` +
      `公式：間隔(晚數)=結束−開始；${buildRuleFormulaDesc(effectiveRule)}\n` +
      `代入：晚數=${nights}\n` +
      `運算：日數=${effectiveRule === 'both' ? `${nights}+1` : effectiveRule === 'one' ? `${nights}` : `max(0, ${nights}−1)`}=${days}\n` +
      `答案：${days}日、${nights}晚`;
    copyText = `【數日子結果】\n${sText}至${eText}(${ruleLabel})\n${days}日・${nights}晚`;
    shareResultText = `${sText}至${eText}(${ruleLabel})：${days}日・${nights}晚`;
    if (days === 0) emptyText = '目前規則下無完整日子端點';
  }

  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: shareResultText,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    mode: 'days',
    daysSubMode: subMode,
    rule: effectiveRule,
    heroValue,
    heroLabel,
    subline,
    intervals: nights,
    endpoints: days,
    diagram: buildDiagram('days', effectiveRule, days, nights, start, undefined, emptyText, subMode),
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

  const totalCm = total * UNIT_TO_CM[unit];
  const stepCm = step * UNIT_TO_CM[unit];
  const rawIntervals = totalCm / stepCm;
  const fullIntervals = Math.floor(rawIntervals + 1e-9);
  const remCm = Math.max(0, totalCm - fullIntervals * stepCm);
  const remInUnit = roundClean(remCm / UNIT_TO_CM[unit], 2);
  const hasRemainder = remCm / stepCm > 1e-6 && remInUnit > 0;

  const endpoints = countEndpointsFromIntervals(fullIntervals, rule);
  const cuts = mode === 'cut' ? (rule === 'loop' ? fullIntervals : Math.max(0, fullIntervals - 1)) : undefined;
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
    const pieces = fullIntervals;
    const actualCuts = cuts!;
    heroValue = hasRemainder ? `剪${actualCuts}刀・${pieces}完整段+尾段` : `剪${actualCuts}刀・出${pieces}段`;
    heroLabel = `切嘢剪段(${rule === 'loop' ? '圍圈' : '直線'})`;
    subline = hasRemainder
      ? `總長${tStr}${u}、每段${sStr}${u}｜尾段剩${remStr}${u}(最後一段窄啲)`
      : `總長${tStr}${u}、每段${sStr}${u}｜啱啱好切出${pieces}段`;
    keyLine = `切出${pieces}段，${rule === 'loop' ? '圍圈' : '直線'}只需要剪${actualCuts}刀。`;
    plain =
      `總長${tStr}${u}，每段${sStr}${u}，可以分到${pieces}段完整長度。\n` +
      (rule === 'loop'
        ? `圍圈切(例如冬甩/圓形蛋糕)剪開每一格都要一刀，所以要剪${actualCuts}刀。`
        : `直線切(例如腸粉/剪繩)刀口喺段同段中間，所以係段數減一：剪${actualCuts}刀。`) +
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
    `已知條件：總長=${tStr}${u}、間距=${sStr}${u}、規則=${mode === 'cut' ? (rule === 'loop' ? '圍圈' : '直線') : ruleLabel}\n` +
    `公式：完整間隔數=floor(總長÷間距)；${mode === 'cut' ? (rule === 'loop' ? '刀數=段數' : '刀數=max(0, 段數−1)') : buildRuleFormulaDesc(rule)}\n` +
    `代入：間隔數=floor(${tStr}÷${sStr})=${fullIntervals}` +
    (hasRemainder ? `(餘數=${remStr}${u})` : `(無餘數)`) +
    `\n運算：${mode === 'cut' ? (rule === 'loop' ? `刀數=${fullIntervals}` : `刀數=${fullIntervals}−1=${cuts}`) : `端點數=${rule === 'both' ? `${fullIntervals}+1` : rule === 'one' || rule === 'loop' ? `${fullIntervals}` : `max(0, ${fullIntervals}−1)`}=${endpoints}`}\n` +
    `答案：${heroValue}`;

  const copyText = `【${MODE_LABELS[mode]}結果】\n總長${tStr}${u}、間距${sStr}${u}(${mode === 'cut' ? (rule === 'loop' ? '圍圈' : '直線') : ruleLabel})\n${heroValue}`;
  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `${MODE_LABELS[mode]}(${mode === 'cut' ? (rule === 'loop' ? '圍圈' : '直線') : ruleLabel})｜總長${tStr}${u}、間距${sStr}${u}：${heroValue}`,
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
    cuts,
    remainder: hasRemainder ? remInUnit : 0,
    unitShort: u,
    diagram: buildDiagram(mode, rule, endpoints, fullIntervals, undefined, cuts),
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}
