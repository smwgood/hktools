import { describe, expect, it } from 'vitest';
import { calcChainedPercent, calcGoalAchievement, calcPercentChange } from './calc-biz-percent';

describe('calc-biz-percent', () => {
  it('calculates percent change and guards zero base', () => {
    expect(calcPercentChange(0, 100)).toEqual({
      valid: false,
      diff: 100,
      percentChange: null,
      direction: 'up',
    });
    expect(calcPercentChange(200, 250)).toEqual({
      valid: true,
      diff: 50,
      percentChange: 25,
      direction: 'up',
    });
    expect(calcPercentChange(200, 150)).toEqual({
      valid: true,
      diff: -50,
      percentChange: -25,
      direction: 'down',
    });
    expect(calcPercentChange(-100, -80)).toEqual({
      valid: true,
      diff: 20,
      percentChange: 20,
      direction: 'up',
    });
  });

  it('calculates goal achievement rate and guards zero/negative target', () => {
    expect(calcGoalAchievement(50, 0).valid).toBe(false);
    expect(calcGoalAchievement(50, -10).ratePercent).toBeNull();
    expect(calcGoalAchievement(85, 100)).toEqual({
      valid: true,
      ratePercent: 85,
      gap: -15,
      isMet: false,
    });
    expect(calcGoalAchievement(120, 100)).toEqual({
      valid: true,
      ratePercent: 120,
      gap: 20,
      isMet: true,
    });
  });

  it('calculates chained percentage changes accurately', () => {
    expect(calcChainedPercent(100, 10, -10)).toEqual({
      valid: true,
      afterFirst: 110,
      finalValue: 99,
      netDiff: -1,
      netPercent: -1,
    });
    expect(calcChainedPercent(1000, -20, 25)).toEqual({
      valid: true,
      afterFirst: 800,
      finalValue: 1000,
      netDiff: 0,
      netPercent: 0,
    });
  });
});
