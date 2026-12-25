import { describe, expect, it } from 'vitest';
import { getBreathingMode, getCycleSeconds, getPhaseAtSecond } from './calc-breathing';

describe('calc-breathing', () => {
  it('returns correct cycle durations for all 3 modes', () => {
    expect(getCycleSeconds(getBreathingMode('4-7-8'))).toBe(19);
    expect(getCycleSeconds(getBreathingMode('box'))).toBe(16);
    expect(getCycleSeconds(getBreathingMode('4-6'))).toBe(10);
  });

  it('tracks phase transitions and cycle counts accurately', () => {
    const m478 = getBreathingMode('4-7-8');
    expect(getPhaseAtSecond(m478, 0)).toMatchObject({
      phaseIndex: 0,
      remainingInPhase: 4,
      cycleCount: 1,
    });
    expect(getPhaseAtSecond(m478, 4)).toMatchObject({
      phaseIndex: 1,
      remainingInPhase: 7,
      cycleCount: 1,
    });
    expect(getPhaseAtSecond(m478, 11)).toMatchObject({
      phaseIndex: 2,
      remainingInPhase: 8,
      cycleCount: 1,
    });
    expect(getPhaseAtSecond(m478, 19)).toMatchObject({
      phaseIndex: 0,
      remainingInPhase: 4,
      cycleCount: 2,
    });
  });

  it('handles negative/unknown inputs safely', () => {
    const fallback = getBreathingMode('unknown');
    expect(fallback.id).toBe('4-7-8');
    expect(getPhaseAtSecond(fallback, -5).cycleCount).toBe(1);
    expect(getPhaseAtSecond(fallback, -5).phaseIndex).toBe(0);
  });
});
