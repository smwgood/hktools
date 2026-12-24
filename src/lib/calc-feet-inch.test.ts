import { describe, expect, it } from 'vitest';
import {
  addSubtractFeetInch,
  cmToFeetInch,
  feetInchToCm,
  parseInchFraction,
} from './calc-feet-inch';

describe('calc-feet-inch', () => {
  it('guards 0 and negative values', () => {
    expect(cmToFeetInch(-5).valid).toBe(false);
    expect(cmToFeetInch(0).totalInches).toBe(0);
    expect(parseInchFraction('-2')).toBeNull();
    expect(parseInchFraction('3/0')).toBeNull();
  });

  it('parses fractions and converts accurately both ways', () => {
    expect(parseInchFraction('1/2')).toBeCloseTo(0.5, 5);
    expect(parseInchFraction('3/8')).toBeCloseTo(0.375, 5);
    expect(parseInchFraction('12 3/4')).toBeCloseTo(12.75, 5);

    const res = feetInchToCm(5, '10 1/2');
    expect(res.valid).toBe(true);
    expect(res.totalInches).toBeCloseTo(70.5, 3);
    expect(res.cm).toBeCloseTo(179.07, 2);
    expect(res.fractionText).toBe(`5' 10 1/2"`);

    const back = cmToFeetInch(res.cm);
    expect(back.valid).toBe(true);
    expect(back.fractionText).toBe(`5' 10 1/2"`);
  });

  it('adds and subtracts feet-inch dimensions', () => {
    const sum = addSubtractFeetInch(2, '6 3/4', 'add', 1, '7 1/2');
    expect(sum.fractionText).toBe(`4' 2 1/4"`);
    const diff = addSubtractFeetInch(1, '2', 'sub', 3, '5');
    expect(diff.totalInches).toBe(0);
  });
});
