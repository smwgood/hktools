import { describe, it, expect } from 'vitest';
import { calcScreenSize } from './calc-screen-size';

describe('calcScreenSize', () => {
  it('16:9 55吋 4K電視換算準確', () => {
    const res = calcScreenSize({
      diagonalInches: 55,
      aspectW: 16,
      aspectH: 9,
      resW: 3840,
      resH: 2160,
    });
    expect(res.valid).toBe(true);
    expect(res.widthCm).toBeCloseTo(121.8, 0);
    expect(res.heightCm).toBeCloseTo(68.5, 0);
    expect(res.ppi).toBe(80);
    expect(res.viewDistMinM).toBeGreaterThan(1);
    expect(res.viewDistMaxM).toBeGreaterThan(res.viewDistMinM);
  });

  it('21:9 34吋螢幕比16:9闊而矮', () => {
    const wide = calcScreenSize({
      diagonalInches: 34,
      aspectW: 21,
      aspectH: 9,
      resW: 3440,
      resH: 1440,
    });
    const std = calcScreenSize({
      diagonalInches: 34,
      aspectW: 16,
      aspectH: 9,
      resW: 3440,
      resH: 1440,
    });
    expect(wide.widthCm).toBeGreaterThan(std.widthCm);
    expect(wide.heightCm).toBeLessThan(std.heightCm);
  });

  it('0或負數防錯', () => {
    expect(
      calcScreenSize({ diagonalInches: 0, aspectW: 16, aspectH: 9, resW: 1920, resH: 1080 }).valid
    ).toBe(false);
    expect(
      calcScreenSize({ diagonalInches: -27, aspectW: 16, aspectH: 9, resW: 1920, resH: 1080 }).valid
    ).toBe(false);
    expect(
      calcScreenSize({ diagonalInches: 27, aspectW: 0, aspectH: 9, resW: 1920, resH: 1080 }).valid
    ).toBe(false);
  });
});
