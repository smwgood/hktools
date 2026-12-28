import { describe, expect, it } from 'vitest';
import { calcDehumidifierSize } from './calc-dehumidifier';

describe('calcDehumidifierSize', () => {
  it('estimates daily capacity and tank size for typical HK studio', () => {
    const res = calcDehumidifierSize({ areaSqft: 150, ceilingFt: 8.5, humidity: 'humid' });
    expect(res.valid).toBe(true);
    expect(res.ceilingFactor).toBe(1);
    expect(res.rawLitersPerDay).toBeCloseTo(16.5, 1);
    expect(res.suggestedMinL).toBe(16);
    expect(res.suggestedMaxL).toBe(20);
    expect(res.tankLabel).toContain('3');
  });

  it('scales upward with higher ceiling and very humid (回南天) mode', () => {
    const normal = calcDehumidifierSize({ areaSqft: 200, ceilingFt: 8.5, humidity: 'normal' });
    const wet = calcDehumidifierSize({ areaSqft: 200, ceilingFt: 10.2, humidity: 'very_humid' });
    expect(wet.valid).toBe(true);
    expect(wet.ceilingFactor).toBeCloseTo(1.2, 2);
    expect(wet.rawLitersPerDay).toBeGreaterThan(normal.rawLitersPerDay);
    expect(wet.suggestedMaxL).toBeGreaterThanOrEqual(26);
    expect(wet.tankLabel).toContain('4.5');
  });

  it('adds laundry drying buffer when enabled', () => {
    const off = calcDehumidifierSize({ areaSqft: 120, ceilingFt: 8.5, humidity: 'humid', laundryDry: false });
    const on = calcDehumidifierSize({ areaSqft: 120, ceilingFt: 8.5, humidity: 'humid', laundryDry: true });
    expect(on.rawLitersPerDay).toBeCloseTo(off.rawLitersPerDay + 3, 1);
    expect(on.laundryBonusL).toBe(3);
  });

  it('rejects invalid area and ceiling inputs', () => {
    expect(calcDehumidifierSize({ areaSqft: 0, ceilingFt: 8.5, humidity: 'humid' }).valid).toBe(false);
    expect(calcDehumidifierSize({ areaSqft: null, ceilingFt: 8.5, humidity: 'humid' }).valid).toBe(false);
    expect(calcDehumidifierSize({ areaSqft: 150, ceilingFt: 0, humidity: 'humid' }).valid).toBe(false);
    expect(calcDehumidifierSize({ areaSqft: 150, ceilingFt: 30, humidity: 'humid' }).valid).toBe(false);
  });
});
