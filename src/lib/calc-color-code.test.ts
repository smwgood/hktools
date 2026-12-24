import { describe, expect, it } from 'vitest';
import { fromHex, fromRgb, parseHex, rgbToHex } from './calc-color-code';

describe('calc-color-code', () => {
  it('rejects invalid HEX and out-of-range RGB values', () => {
    expect(parseHex('#12345')).toBeNull();
    expect(parseHex('zzzzzz')).toBeNull();
    expect(rgbToHex(256, 0, 0)).toBeNull();
    expect(rgbToHex(-1, 100, 100)).toBeNull();
  });

  it('parses 3-digit and 6-digit HEX accurately with or without #', () => {
    const shortRes = fromHex('f0a');
    expect(shortRes?.hex).toBe('#FF00AA');
    expect(shortRes?.rgb).toEqual({ r: 255, g: 0, b: 170 });

    const longRes = fromHex('#2563eb');
    expect(longRes?.hex).toBe('#2563EB');
    expect(longRes?.rgb).toEqual({ r: 37, g: 99, b: 235 });
    expect(longRes?.hsl.h).toBe(221);
  });

  it('keeps RGB and HEX round-trip conversion consistent', () => {
    const res = fromRgb(16, 185, 129);
    expect(res?.hex).toBe('#10B981');
    const back = fromHex(res!.hex);
    expect(back?.rgb).toEqual({ r: 16, g: 185, b: 129 });
  });
});
