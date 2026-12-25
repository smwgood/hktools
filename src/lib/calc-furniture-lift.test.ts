import { describe, expect, it } from 'vitest';
import { checkFurnitureLift, cmToInchDisplay, inchToCm } from './calc-furniture-lift';

describe('calc-furniture-lift', () => {
  it('sofa 200x90x85 fits tightly upright in lift 140x150x230, door 90x210', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 90,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('tight');
    expect(res.best?.shortOrientationLabel).toBe('需打直企');
    expect(res.best?.minMargin).toBeLessThanOrEqual(5);
    expect(res.best?.doorWidthMargin).toBeGreaterThanOrEqual(0);
    expect(res.warningText).toBe('量度誤差及包裝都可能令傢俬無法進入');
    expect(res.homeDoorChecked).toBe(false);
    expect(res.shareText).toContain('852kit判斷：僅僅入到(需打直企)');
  });

  it('sofa 200x90x85 with 85cm door hits exact 0cm door margin', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 85,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('tight');
    expect(res.best?.doorWidthMargin).toBe(0);
    expect(res.best?.shortOrientationLabel).toBe('需打直企');
  });

  it('fridge 70x70x180 fits easily in lift 110x120x220, door 80x210', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 70,
      furnitureWidthCm: 70,
      furnitureHeightCm: 180,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 110,
      liftDepthCm: 120,
      liftHeightCm: 220,
      doorWidthCm: 80,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('easy');
    expect(res.best?.passesAll).toBe(true);
    expect(res.best?.minMargin).toBeGreaterThanOrEqual(5);
  });

  it('mattress 190x150x25 fails lift 110x120x220, door 80x210 and identifies door width blocker', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 190,
      furnitureWidthCm: 150,
      furnitureHeightCm: 25,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 110,
      liftDepthCm: 120,
      liftHeightCm: 220,
      doorWidthCm: 80,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('fail');
    expect(res.allFailureLabels.some((lbl) => lbl.includes('𨋢門闊度'))).toBe(true);
  });

  it('converts cm and inches back and forth without significant drift', () => {
    const originalCm = 140;
    const inches = cmToInchDisplay(originalCm);
    const backCm = inchToCm(inches);
    expect(Math.abs(backCm - originalCm)).toBeLessThan(0.05);
  });

  it('handles empty, zero, negative, and extreme values without NaN', () => {
    expect(
      checkFurnitureLift({
        furnitureLengthCm: null,
        furnitureWidthCm: 90,
        furnitureHeightCm: 85,
        includePackaging: false,
        packagingMarginCm: 2,
        liftWidthCm: 140,
        liftDepthCm: 150,
        liftHeightCm: 230,
        doorWidthCm: 90,
        doorHeightCm: 210,
      }).status
    ).toBe('empty');

    expect(
      checkFurnitureLift({
        furnitureLengthCm: 0,
        furnitureWidthCm: 90,
        furnitureHeightCm: 85,
        includePackaging: false,
        packagingMarginCm: 2,
        liftWidthCm: 140,
        liftDepthCm: 150,
        liftHeightCm: 230,
        doorWidthCm: 90,
        doorHeightCm: 210,
      }).status
    ).toBe('invalid');

    expect(
      checkFurnitureLift({
        furnitureLengthCm: -10,
        furnitureWidthCm: 90,
        furnitureHeightCm: 85,
        includePackaging: false,
        packagingMarginCm: 2,
        liftWidthCm: 140,
        liftDepthCm: 150,
        liftHeightCm: 230,
        doorWidthCm: 90,
        doorHeightCm: 210,
      }).status
    ).toBe('invalid');

    expect(
      checkFurnitureLift({
        furnitureLengthCm: 99999,
        furnitureWidthCm: 90,
        furnitureHeightCm: 85,
        includePackaging: false,
        packagingMarginCm: 2,
        liftWidthCm: 140,
        liftDepthCm: 150,
        liftHeightCm: 230,
        doorWidthCm: 90,
        doorHeightCm: 210,
      }).status
    ).toBe('invalid');
  });

  it('applies packaging margin and home door check accurately', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 100,
      furnitureWidthCm: 60,
      furnitureHeightCm: 80,
      includePackaging: true,
      packagingMarginCm: 2,
      liftWidthCm: 120,
      liftDepthCm: 120,
      liftHeightCm: 220,
      doorWidthCm: 90,
      doorHeightCm: 210,
      homeDoorWidthCm: 61,
      homeDoorHeightCm: 200,
    });
    expect(res.effectiveFurnitureCm).toEqual({ length: 102, width: 62, height: 82 });
    expect(res.homeDoorChecked).toBe(true);
    expect(res.status).toBe('fail');
    expect(res.allFailureLabels.some((l) => l.includes('大門闊度'))).toBe(true);
  });
});
