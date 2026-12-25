import { buildResultShareText } from './share';

export type BallColor = 'red' | 'blue' | 'green';
export type MarkSixMode = 'single' | 'multiple' | 'banker';
export type PoolPreset = 'all' | 'birthday' | 'custom';
export type ConsecutiveLimit = 'any' | 'none' | 'maxOnePair';

export const RED_BALLS = [1, 2, 7, 8, 12, 13, 18, 19, 23, 24, 29, 30, 34, 35, 40, 45, 46] as const;
export const BLUE_BALLS = [3, 4, 9, 10, 14, 15, 20, 25, 26, 31, 36, 37, 41, 42, 47, 48] as const;
export const GREEN_BALLS = [5, 6, 11, 16, 17, 21, 22, 27, 28, 32, 33, 38, 39, 43, 44, 49] as const;

const RED_SET = new Set<number>(RED_BALLS);
const BLUE_SET = new Set<number>(BLUE_BALLS);
const GREEN_SET = new Set<number>(GREEN_BALLS);

export const ALL_BALLS: number[] = Array.from({ length: 49 }, (_, i) => i + 1);
export const BIRTHDAY_BALLS: number[] = Array.from({ length: 31 }, (_, i) => i + 1);

export interface ColorTarget {
  red: number;
  blue: number;
  green: number;
}

export interface AdvancedFilters {
  oddCount: number | null; // null = 全隨機, 0..6 = 指定單數數量
  smallCount: number | null; // null = 全隨機, 0..6 = 指定細(1-24)數量
  consecutive: ConsecutiveLimit;
  sumMin: number | null;
  sumMax: number | null;
  maxSameTail: 1 | 2 | null;
}

export const DEFAULT_FILTERS: AdvancedFilters = {
  oddCount: null,
  smallCount: null,
  consecutive: 'any',
  sumMin: null,
  sumMax: null,
  maxSameTail: null,
};

export interface BallStats {
  red: number;
  blue: number;
  green: number;
  odd: number;
  even: number;
  sum: number;
}

export interface SingleTicket {
  id: string;
  numbers: number[];
  locked: boolean;
}

export interface GenerationResult<T> {
  ok: boolean;
  error?: string;
  data?: T;
  warning?: string;
}

export type RngFn = () => number;

export function createCryptoRng(): RngFn {
  return () => {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  };
}

export function getBallColor(n: number): BallColor {
  if (RED_SET.has(n)) return 'red';
  if (BLUE_SET.has(n)) return 'blue';
  if (GREEN_SET.has(n)) return 'green';
  return 'red';
}

export function getBallColorLabel(n: number): string {
  const c = getBallColor(n);
  if (c === 'red') return '紅';
  if (c === 'blue') return '藍';
  return '綠';
}

export function formatBall(n: number): string {
  return String(n).padStart(2, '0');
}

export function sortNums(nums: number[]): number[] {
  return [...nums].sort((a, b) => a - b);
}

export function calcBallStats(nums: number[]): BallStats {
  let red = 0;
  let blue = 0;
  let green = 0;
  let odd = 0;
  let even = 0;
  let sum = 0;

  for (const n of nums) {
    const c = getBallColor(n);
    if (c === 'red') red += 1;
    else if (c === 'blue') blue += 1;
    else green += 1;

    if (n % 2 === 1) odd += 1;
    else even += 1;

    sum += n;
  }

  return { red, blue, green, odd, even, sum };
}

export function combinationsCount(n: number, k: number): number {
  if (k < 0 || n < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i += 1) {
    res = Math.round((res * (n - r + i)) / i);
  }
  return res;
}

export function expandCombinations(nums: number[], k: number, maxCount = 84): number[][] {
  const sorted = sortNums(Array.from(new Set(nums)));
  if (k < 0 || k > sorted.length) return [];
  const total = combinationsCount(sorted.length, k);
  if (total > maxCount) return [];

  const result: number[][] = [];
  const path: number[] = [];

  function dfs(start: number) {
    if (path.length === k) {
      result.push([...path]);
      return;
    }
    const need = k - path.length;
    for (let i = start; i <= sorted.length - need; i += 1) {
      path.push(sorted[i]);
      dfs(i + 1);
      path.pop();
    }
  }

  dfs(0);
  return result;
}

export function expandBankerCombinations(
  bankers: number[],
  legs: number[],
  maxCount = 84
): number[][] {
  const bSorted = sortNums(Array.from(new Set(bankers)));
  const lSorted = sortNums(Array.from(new Set(legs))).filter((n) => !bSorted.includes(n));
  const need = 6 - bSorted.length;
  if (need < 0 || need > lSorted.length) return [];
  if (combinationsCount(lSorted.length, need) > maxCount) return [];
  return expandCombinations(lSorted, need, maxCount).map((combo) => sortNums([...bSorted, ...combo]));
}

export function countConsecutivePairs(sortedNums: number[]): number {
  let pairs = 0;
  for (let i = 1; i < sortedNums.length; i += 1) {
    if (sortedNums[i] - sortedNums[i - 1] === 1) pairs += 1;
  }
  return pairs;
}

export function hasActiveFilters(filters: AdvancedFilters): boolean {
  return (
    filters.oddCount !== null ||
    filters.smallCount !== null ||
    filters.consecutive !== 'any' ||
    filters.sumMin !== null ||
    filters.sumMax !== null ||
    filters.maxSameTail !== null
  );
}

export function matchesFilters(sortedNums: number[], filters: AdvancedFilters): boolean {
  const len = sortedNums.length;
  if (filters.oddCount !== null && len === 6) {
    const odds = sortedNums.filter((n) => n % 2 === 1).length;
    if (odds !== filters.oddCount) return false;
  }
  if (filters.smallCount !== null && len === 6) {
    const smalls = sortedNums.filter((n) => n <= 24).length;
    if (smalls !== filters.smallCount) return false;
  }
  if (filters.consecutive !== 'any') {
    const pairs = countConsecutivePairs(sortedNums);
    if (filters.consecutive === 'none' && pairs > 0) return false;
    if (filters.consecutive === 'maxOnePair' && pairs > 1) return false;
  }
  if (filters.sumMin !== null || filters.sumMax !== null) {
    const sum = sortedNums.reduce((a, b) => a + b, 0);
    if (filters.sumMin !== null && sum < filters.sumMin) return false;
    if (filters.sumMax !== null && sum > filters.sumMax) return false;
  }
  if (filters.maxSameTail !== null) {
    const counts = new Map<number, number>();
    for (const n of sortedNums) {
      const t = n % 10;
      const next = (counts.get(t) ?? 0) + 1;
      if (next > filters.maxSameTail) return false;
      counts.set(t, next);
    }
  }
  return true;
}

function shuffle<T>(arr: T[], rng: RngFn): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sampleFrom<T>(arr: T[], count: number, rng: RngFn): T[] {
  if (count <= 0) return [];
  return shuffle(arr, rng).slice(0, count);
}

export function validateColorTarget(
  target: ColorTarget,
  totalSize: number,
  fixedNums: number[],
  availablePool: number[]
): string | null {
  if (target.red < 0 || target.blue < 0 || target.green < 0) {
    return '紅/藍/綠波數量唔可以係負數。';
  }
  const sum = target.red + target.blue + target.green;
  if (sum !== totalSize) {
    return `顏色總數(${sum})同目標號碼數(${totalSize})唔一致。`;
  }

  const fixedStats = calcBallStats(fixedNums);
  const availRed = availablePool.filter((n) => getBallColor(n) === 'red').length;
  const availBlue = availablePool.filter((n) => getBallColor(n) === 'blue').length;
  const availGreen = availablePool.filter((n) => getBallColor(n) === 'green').length;

  const issues: string[] = [];
  if (fixedStats.red > target.red) issues.push(`已選紅波(${fixedStats.red})超出設定(${target.red})`);
  if (fixedStats.blue > target.blue) issues.push(`已選藍波(${fixedStats.blue})超出設定(${target.blue})`);
  if (fixedStats.green > target.green) issues.push(`已選綠波(${fixedStats.green})超出設定(${target.green})`);

  if (availRed < target.red - fixedStats.red) issues.push(`可選紅波唔夠(欠${target.red - fixedStats.red - availRed}個)`);
  if (availBlue < target.blue - fixedStats.blue) issues.push(`可選藍波唔夠(欠${target.blue - fixedStats.blue - availBlue}個)`);
  if (availGreen < target.green - fixedStats.green) issues.push(`可選綠波唔夠(欠${target.green - fixedStats.green - availGreen}個)`);

  return issues.length > 0 ? issues.join('；') : null;
}

function drawCandidate(
  totalSize: number,
  fixedNums: number[],
  availPool: number[],
  colorTarget: ColorTarget | null,
  rng: RngFn
): number[] | null {
  const need = totalSize - fixedNums.length;
  if (need < 0) return null;

  if (!colorTarget) {
    if (availPool.length < need) return null;
    return sortNums([...fixedNums, ...sampleFrom(availPool, need, rng)]);
  }

  const fixedStats = calcBallStats(fixedNums);
  const needR = colorTarget.red - fixedStats.red;
  const needB = colorTarget.blue - fixedStats.blue;
  const needG = colorTarget.green - fixedStats.green;
  if (needR < 0 || needB < 0 || needG < 0) return null;

  const rPool = availPool.filter((n) => getBallColor(n) === 'red');
  const bPool = availPool.filter((n) => getBallColor(n) === 'blue');
  const gPool = availPool.filter((n) => getBallColor(n) === 'green');
  if (rPool.length < needR || bPool.length < needB || gPool.length < needG) return null;

  return sortNums([
    ...fixedNums,
    ...sampleFrom(rPool, needR, rng),
    ...sampleFrom(bPool, needB, rng),
    ...sampleFrom(gPool, needG, rng),
  ]);
}

export interface DrawOptions {
  totalSize: number;
  fixedNums?: number[];
  excludedNums?: number[];
  basePool?: number[];
  colorTarget?: ColorTarget | null;
  filters?: AdvancedFilters;
  avoidSet?: Set<number>;
  maxAttempts?: number;
  rng?: RngFn;
}

export function drawMatchingSet(opts: DrawOptions): GenerationResult<number[]> {
  const rng = opts.rng ?? createCryptoRng();
  const maxAttempts = opts.maxAttempts ?? 2000;
  const filters = opts.filters ?? DEFAULT_FILTERS;
  const fixed = sortNums(Array.from(new Set(opts.fixedNums ?? []))).filter((n) => n >= 1 && n <= 49);
  const excludedSet = new Set(opts.excludedNums ?? []);

  for (const n of fixed) {
    if (excludedSet.has(n)) {
      return { ok: false, error: `號碼 ${formatBall(n)} 唔可以同時係必選/膽同排除。` };
    }
  }

  if (fixed.length > opts.totalSize) {
    return { ok: false, error: `已選固定號碼(${fixed.length})超過目標數量(${opts.totalSize})。` };
  }

  if (filters.sumMin !== null && filters.sumMax !== null && filters.sumMin > filters.sumMax) {
    return { ok: false, error: '總和下限唔可以大過上限。' };
  }

  const baseSet = new Set((opts.basePool ?? ALL_BALLS).filter((n) => n >= 1 && n <= 49));
  const fixedSet = new Set(fixed);
  const availPool = [...baseSet].filter((n) => !excludedSet.has(n) && !fixedSet.has(n));

  if (opts.colorTarget) {
    const colorErr = validateColorTarget(opts.colorTarget, opts.totalSize, fixed, availPool);
    if (colorErr) return { ok: false, error: colorErr };
  } else if (availPool.length < opts.totalSize - fixed.length) {
    return {
      ok: false,
      error: `可用號碼唔夠(剩${availPool.length}個，仲需要${opts.totalSize - fixed.length}個)。`,
    };
  }

  // If avoidSet is provided, first try drawing from unpicked numbers (bounded attempts)
  const avoidPool = opts.avoidSet
    ? availPool.filter((n) => !opts.avoidSet!.has(n))
    : [];
  const canTryAvoid =
    opts.avoidSet &&
    avoidPool.length >= opts.totalSize - fixed.length &&
    (!opts.colorTarget ||
      validateColorTarget(opts.colorTarget, opts.totalSize, fixed, avoidPool) === null);

  if (canTryAvoid) {
    const avoidAttempts = Math.min(200, maxAttempts);
    for (let i = 0; i < avoidAttempts; i += 1) {
      const cand = drawCandidate(opts.totalSize, fixed, avoidPool, opts.colorTarget ?? null, rng);
      if (cand && matchesFilters(cand, filters)) {
        return { ok: true, data: cand };
      }
    }
  }

  const useFilters = hasActiveFilters(filters);
  const attempts = useFilters ? maxAttempts : 10;
  for (let i = 0; i < attempts; i += 1) {
    const cand = drawCandidate(opts.totalSize, fixed, availPool, opts.colorTarget ?? null, rng);
    if (cand && matchesFilters(cand, filters)) {
      return { ok: true, data: cand };
    }
  }

  return {
    ok: false,
    error: '喺目前篩選條件下搵唔到符合嘅組合，建議放寬顏色/單雙/大細/連號/總和或尾數限制。',
  };
}

export function generateSingleTickets(opts: {
  count: number;
  existing?: SingleTicket[];
  requiredNums?: number[];
  excludedNums?: number[];
  basePool?: number[];
  colorTarget?: ColorTarget | null;
  filters?: AdvancedFilters;
  spreadNumbers?: boolean;
  rng?: RngFn;
}): GenerationResult<SingleTicket[]> {
  const count = Math.min(20, Math.max(1, Math.floor(opts.count)));
  const rng = opts.rng ?? createCryptoRng();
  const locked = (opts.existing ?? []).filter((t) => t.locked).slice(0, count);
  const needCount = count - locked.length;
  const result: SingleTicket[] = [...locked];
  const avoidSet = opts.spreadNumbers ? new Set<number>() : undefined;
  if (avoidSet) {
    for (const t of locked) for (const n of t.numbers) avoidSet.add(n);
  }

  for (let i = 0; i < needCount; i += 1) {
    const draw = drawMatchingSet({
      totalSize: 6,
      fixedNums: opts.requiredNums,
      excludedNums: opts.excludedNums,
      basePool: opts.basePool,
      colorTarget: opts.colorTarget,
      filters: opts.filters,
      avoidSet,
      rng,
    });
    if (!draw.ok || !draw.data) {
      return { ok: false, error: draw.error };
    }
    if (avoidSet) {
      for (const n of draw.data) avoidSet.add(n);
    }
    result.push({
      id: `t-${Date.now()}-${i}-${Math.floor(rng() * 1e6)}`,
      numbers: draw.data,
      locked: false,
    });
  }

  return { ok: true, data: result };
}

export function generateMultiplePool(opts: {
  poolSize: number;
  requiredNums?: number[];
  lockedNums?: number[];
  excludedNums?: number[];
  basePool?: number[];
  colorTarget?: ColorTarget | null;
  filters?: AdvancedFilters;
  rng?: RngFn;
}): GenerationResult<{ numbers: number[]; totalBets: number }> {
  const poolSize = Math.min(12, Math.max(7, Math.floor(opts.poolSize)));
  const fixed = sortNums(Array.from(new Set([...(opts.requiredNums ?? []), ...(opts.lockedNums ?? [])])));
  const draw = drawMatchingSet({
    totalSize: poolSize,
    fixedNums: fixed,
    excludedNums: opts.excludedNums,
    basePool: opts.basePool,
    colorTarget: opts.colorTarget,
    filters: opts.filters,
    rng: opts.rng,
  });
  if (!draw.ok || !draw.data) {
    return { ok: false, error: draw.error };
  }
  return {
    ok: true,
    data: {
      numbers: draw.data,
      totalBets: combinationsCount(draw.data.length, 6),
    },
  };
}

export function generateBankerDrag(opts: {
  bankers: number[];
  legCount: number;
  fixedLegs?: number[];
  excludedNums?: number[];
  basePool?: number[];
  colorTarget?: ColorTarget | null;
  filters?: AdvancedFilters;
  rng?: RngFn;
}): GenerationResult<{ bankers: number[]; legs: number[]; totalBets: number }> {
  const bankers = sortNums(Array.from(new Set(opts.bankers))).filter((n) => n >= 1 && n <= 49);
  if (bankers.length < 1 || bankers.length > 5) {
    return { ok: false, error: '膽數必須介乎1至5個。' };
  }
  const minLegs = 6 - bankers.length;
  const legCount = Math.floor(opts.legCount);
  if (legCount < minLegs) {
    return { ok: false, error: `揀咗${bankers.length}個膽，腳數最少要有${minLegs}個先夠組成一注。` };
  }
  const totalSize = bankers.length + legCount;
  if (totalSize > 49) {
    return { ok: false, error: '膽加腳總數唔可以超過49個。' };
  }

  const fixedLegs = sortNums(Array.from(new Set(opts.fixedLegs ?? []))).filter((n) => n >= 1 && n <= 49);
  const bankerSet = new Set(bankers);
  for (const n of fixedLegs) {
    if (bankerSet.has(n)) {
      return { ok: false, error: `號碼 ${formatBall(n)} 唔可以同時係膽同腳。` };
    }
  }

  const combinedFixed = sortNums([...bankers, ...fixedLegs]);
  const draw = drawMatchingSet({
    totalSize,
    fixedNums: combinedFixed,
    excludedNums: opts.excludedNums,
    basePool: opts.basePool,
    colorTarget: opts.colorTarget,
    filters: opts.filters,
    rng: opts.rng,
  });
  if (!draw.ok || !draw.data) {
    return { ok: false, error: draw.error };
  }

  const legs = draw.data.filter((n) => !bankerSet.has(n));
  return {
    ok: true,
    data: {
      bankers,
      legs,
      totalBets: combinationsCount(legs.length, 6 - bankers.length),
    },
  };
}

export function formatColorTargetLabel(target: ColorTarget | null): string | null {
  if (!target) return null;
  return `顏色：${target.red}紅${target.blue}藍${target.green}綠`;
}

export function buildSingleCopyText(
  tickets: SingleTicket[],
  colorTarget: ColorTarget | null = null
): string {
  const lines = tickets.map(
    (t, idx) => `第${idx + 1}注：${t.numbers.map(formatBall).join(' ')}`
  );
  const colorLine = formatColorTargetLabel(colorTarget);
  if (colorLine) lines.push(colorLine);
  return lines.join('\n');
}

export function buildMultipleCopyText(
  numbers: number[],
  totalBets: number,
  colorTarget: ColorTarget | null = null
): string {
  const lines = [
    `複式號碼：${sortNums(numbers).map(formatBall).join(' ')}`,
    `共${totalBets}注`,
  ];
  const colorLine = formatColorTargetLabel(colorTarget);
  if (colorLine) lines.push(colorLine);
  return lines.join('\n');
}

export function buildBankerCopyText(
  bankers: number[],
  legs: number[],
  totalBets: number,
  colorTarget: ColorTarget | null = null
): string {
  const lines = [
    `膽：${sortNums(bankers).map(formatBall).join(' ')}`,
    `腳：${sortNums(legs).map(formatBall).join(' ')}`,
    `共${totalBets}注`,
  ];
  const colorLine = formatColorTargetLabel(colorTarget);
  if (colorLine) lines.push(colorLine);
  return lines.join('\n');
}

export function buildMarkSixShareText(copyText: string): string {
  return buildResultShareText({
    icon: '🎱',
    title: '六合彩隨機號碼',
    resultText: copyText,
    cta: '你都抽吓：',
    slug: 'mark-six-random',
    url: '/tools/mark-six-random/',
  });
}
