import { describe, expect, it } from 'vitest';
import { clampItemsToRoom, cmToSqft, evaluateLayout, findEmptySpot, rotateItem, type PlacedItem } from './calc-furniture-layout';

describe('calcFurnitureLayout', () => {
  it('computes rounded integer sqft and clean ok status', () => {
    expect(cmToSqft(240, 270)).toBe(70);
    const items: PlacedItem[] = [
      { uid: '1', name: '單人床', wCm: 90, hCm: 190, xCm: 0, yCm: 0, color: '#38bdf8' },
      { uid: '2', name: '書枱', wCm: 100, hCm: 60, xCm: 140, yCm: 0, color: '#a78bfa' },
    ];
    const res = evaluateLayout(240, 270, items);
    expect(res.validRoom).toBe(true);
    expect(res.fitStatus).toBe('ok');
    expect(res.overlappingPairs).toHaveLength(0);
    expect(Number.isInteger(res.coveragePct)).toBe(true);
    expect(res.shareText).toContain('furniture-layout');
  });

  it('detects overlapping furniture and too-big items', () => {
    const overlapItems: PlacedItem[] = [
      { uid: '1', name: '單人床', wCm: 90, hCm: 190, xCm: 0, yCm: 0, color: '#38bdf8' },
      { uid: '2', name: '衣櫃', wCm: 120, hCm: 60, xCm: 50, yCm: 50, color: '#34d399' },
    ];
    const r1 = evaluateLayout(240, 270, overlapItems);
    expect(r1.fitStatus).toBe('error');
    expect(r1.overlappingPairs).toEqual([['單人床', '衣櫃']]);

    const bigItems: PlacedItem[] = [
      { uid: '3', name: '梳化', wCm: 260, hCm: 85, xCm: 0, yCm: 0, color: '#fb923c' },
    ];
    const r2 = evaluateLayout(240, 270, bigItems);
    expect(r2.fitStatus).toBe('error');
    expect(r2.tooBigNames).toEqual(['梳化']);
  });

  it('rotates items 90 degrees and clamps inside room bounds', () => {
    const rotated = rotateItem(
      { uid: '1', name: '書枱', wCm: 100, hCm: 60, xCm: 150, yCm: 200, color: '#a78bfa' },
      240,
      270
    );
    expect(rotated.wCm).toBe(60);
    expect(rotated.hCm).toBe(100);
    expect(rotated.xCm + rotated.wCm).toBeLessThanOrEqual(240);
    expect(rotated.yCm + rotated.hCm).toBeLessThanOrEqual(270);
  });

  it('finds a non-overlapping spot for newly added furniture and clamps on shrink', () => {
    const existing: PlacedItem[] = [
      { uid: '1', name: '單人床', wCm: 90, hCm: 190, xCm: 0, yCm: 0, color: '#38bdf8' },
    ];
    const spot = findEmptySpot(240, 270, 120, 60, existing);
    const placed: PlacedItem = { uid: '2', name: '衣櫃', wCm: 120, hCm: 60, xCm: spot.xCm, yCm: spot.yCm, color: '#34d399' };
    expect(evaluateLayout(240, 270, [...existing, placed]).overlappingPairs).toHaveLength(0);

    const clamped = clampItemsToRoom(
      [{ uid: '2', name: '書枱', wCm: 100, hCm: 60, xCm: 140, yCm: 180, color: '#a78bfa' }],
      200,
      200
    );
    expect(clamped[0].xCm).toBe(100);
    expect(clamped[0].yCm).toBe(140);
  });
});
