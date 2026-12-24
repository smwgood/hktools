import { describe, it, expect } from 'vitest';
import { checkBaggage } from './calc-baggage-check';

describe('calcBaggageCheck', () => {
  it('剛好達上限應該通過', () => {
    const res = checkBaggage({
      lengthCm: 56,
      widthCm: 36,
      heightCm: 23,
      weightKg: 7,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });

    expect(res.valid).toBe(true);
    expect(res.sumCm).toBe(115);
    expect(res.passed).toBe(true);
    expect(res.issues).toEqual([]);
  });

  it('超出重量時標示超重數值', () => {
    const res = checkBaggage({
      lengthCm: 50,
      widthCm: 35,
      heightCm: 20,
      weightKg: 8.5,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });

    expect(res.passed).toBe(false);
    expect(res.overWeightKg).toBe(1.5);
    expect(res.issues.some((i) => i.includes('超重'))).toBe(true);
  });

  it('超出三邊和時標示超出數值', () => {
    const res = checkBaggage({
      lengthCm: 75,
      widthCm: 55,
      heightCm: 33,
      weightKg: 18,
      maxL: 0,
      maxW: 0,
      maxH: 0,
      maxSumCm: 158,
      maxWeightKg: 20,
    });

    expect(res.sumCm).toBe(163);
    expect(res.passed).toBe(false);
    expect(res.overSumCm).toBe(5);
  });

  it('0 或負數防錯', () => {
    const empty = checkBaggage({
      lengthCm: 0,
      widthCm: -10,
      heightCm: Number.NaN,
      weightKg: 0,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });
    expect(empty.valid).toBe(false);
    expect(empty.sumCm).toBe(0);
    expect(empty.overWeightKg).toBe(0);
  });
});
