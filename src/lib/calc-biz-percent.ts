function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export interface PercentChangeResult {
  valid: boolean;
  diff: number;
  percentChange: number | null;
  direction: 'up' | 'down' | 'same' | 'invalid';
}

export function calcPercentChange(fromValue: number, toValue: number): PercentChangeResult {
  if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) {
    return { valid: false, diff: 0, percentChange: null, direction: 'invalid' };
  }
  const diff = roundTo(toValue - fromValue, 4);
  if (fromValue === 0) {
    return {
      valid: false,
      diff,
      percentChange: null,
      direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same',
    };
  }
  const percentChange = roundTo(((toValue - fromValue) / Math.abs(fromValue)) * 100, 2);
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
  return { valid: true, diff, percentChange, direction };
}

export interface GoalAchievementResult {
  valid: boolean;
  ratePercent: number | null;
  gap: number;
  isMet: boolean;
}

export function calcGoalAchievement(actual: number, target: number): GoalAchievementResult {
  if (!Number.isFinite(actual) || !Number.isFinite(target)) {
    return { valid: false, ratePercent: null, gap: 0, isMet: false };
  }
  const gap = roundTo(actual - target, 4);
  if (target <= 0) {
    return { valid: false, ratePercent: null, gap, isMet: false };
  }
  const ratePercent = roundTo((actual / target) * 100, 2);
  return {
    valid: true,
    ratePercent,
    gap,
    isMet: actual >= target,
  };
}

export interface ChainedPercentResult {
  valid: boolean;
  afterFirst: number;
  finalValue: number;
  netDiff: number;
  netPercent: number;
}

export function calcChainedPercent(base: number, firstPercent: number, secondPercent: number): ChainedPercentResult {
  if (!Number.isFinite(base) || !Number.isFinite(firstPercent) || !Number.isFinite(secondPercent)) {
    return { valid: false, afterFirst: 0, finalValue: 0, netDiff: 0, netPercent: 0 };
  }
  const afterFirst = roundTo(base * (1 + firstPercent / 100), 4);
  const finalValue = roundTo(base * (1 + firstPercent / 100) * (1 + secondPercent / 100), 4);
  const netDiff = roundTo(finalValue - base, 4);
  const netPercent = roundTo(((1 + firstPercent / 100) * (1 + secondPercent / 100) - 1) * 100, 2);
  return {
    valid: true,
    afterFirst,
    finalValue,
    netDiff,
    netPercent,
  };
}
