import { describe, expect, it } from 'vitest';
import { buildTapSummaryText, decrementCount, incrementCount } from './calc-tap-counter';

describe('calc-tap-counter', () => {
  it('increments and decrements safely without going negative', () => {
    expect(incrementCount(0)).toBe(1);
    expect(incrementCount(-3)).toBe(1);
    expect(decrementCount(0)).toBe(0);
    expect(decrementCount(5)).toBe(4);
  });

  it('formats plain text summary cleanly', () => {
    expect(buildTapSummaryText('今日忍住唔鬧人', 12)).toBe('今日忍住唔鬧人：12次');
    expect(buildTapSummaryText('   ', -2)).toBe('自訂計次：0次');
  });
});
