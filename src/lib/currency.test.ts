import { describe, expect, it } from 'vitest';
import { formatHkdAmount, formatHkdCents } from './currency';

describe('shared HKD currency formatter', () => {
  it('formats cents cleanly without unnecessary trailing zeros', () => {
    expect(formatHkdCents(27500)).toBe('$275');
    expect(formatHkdCents(8880)).toBe('$88.8');
    expect(formatHkdCents(8885)).toBe('$88.85');
    expect(formatHkdCents(110000)).toBe('$1,100');
    expect(formatHkdCents(-2500)).toBe('-$25');
    expect(formatHkdCents(0)).toBe('$0');
    expect(formatHkdCents(3400)).toBe('$34');
  });

  it('supports fixed 2 decimal places for exact-cent mode', () => {
    expect(formatHkdCents(27500, { fixed2: true })).toBe('$275.00');
    expect(formatHkdCents(3334, { fixed2: true })).toBe('$33.34');
    expect(formatHkdCents(3333, { fixed2: true })).toBe('$33.33');
    expect(formatHkdCents(-2500, { fixed2: true })).toBe('-$25.00');
  });

  it('formats floating HKD amounts safely', () => {
    expect(formatHkdAmount(275)).toBe('$275');
    expect(formatHkdAmount(2.0)).toBe('$2');
    expect(formatHkdAmount(1.8)).toBe('$1.8');
    expect(formatHkdAmount(0.2)).toBe('$0.2');
    expect(formatHkdAmount(1.85)).toBe('$1.85');
    expect(formatHkdAmount(88.8)).toBe('$88.8');
    expect(formatHkdAmount(88.85)).toBe('$88.85');
    expect(formatHkdAmount(-25)).toBe('-$25');
    expect(formatHkdAmount(NaN)).toBe('$0');
  });
});
