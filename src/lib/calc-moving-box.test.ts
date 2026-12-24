import { describe, it, expect } from 'vitest';
import { calcMovingBoxes } from './calc-moving-box';

describe('calcMovingBoxes', () => {
  it('細單位與大單位梯級估算合理', () => {
    const small = calcMovingBoxes({
      areaSqft: 280,
      rooms: 1,
      bigItems: 2,
      needStorage: true,
    });
    const large = calcMovingBoxes({
      areaSqft: 900,
      rooms: 3,
      bigItems: 10,
      needStorage: true,
    });

    expect(small.valid).toBe(true);
    expect(large.valid).toBe(true);
    expect(large.totalBoxes).toBeGreaterThan(small.totalBoxes);
    expect(small.largeBoxes + small.mediumBoxes + small.smallBoxes).toBe(small.totalBoxes);
    expect(large.suggestedStorageLabel).toContain('40');
  });

  it('0 或負數防錯', () => {
    const empty = calcMovingBoxes({
      areaSqft: 0,
      rooms: -1,
      bigItems: 0,
      needStorage: false,
    });
    expect(empty.valid).toBe(false);
    expect(empty.totalBoxes).toBe(0);
    expect(empty.tapeRolls).toBe(0);
  });

  it('唔需要迷你倉時只顯示搬屋紙箱提示', () => {
    const res = calcMovingBoxes({
      areaSqft: 400,
      rooms: 2,
      bigItems: 4,
      needStorage: false,
    });
    expect(res.suggestedStorageLabel).toContain('暫無需要');
  });
});
