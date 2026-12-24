import { describe, it, expect } from 'vitest';
import { calcPaperSize } from './calc-paper-size';

describe('calcPaperSize', () => {
  it('A4 300DPI換算準確(無出血位與含3mm出血位)', () => {
    const net = calcPaperSize(210, 297, 300, false, 3);
    expect(net.widthMm).toBe(210);
    expect(net.heightMm).toBe(297);
    expect(net.widthIn).toBe(8.27);
    expect(net.heightIn).toBe(11.69);
    expect(net.widthPx).toBe(2480);
    expect(net.heightPx).toBe(3508);

    const bleed = calcPaperSize(210, 297, 300, true, 3);
    expect(bleed.widthMm).toBe(216);
    expect(bleed.heightMm).toBe(303);
    expect(bleed.widthCm).toBe(21.6);
    expect(bleed.heightCm).toBe(30.3);
  });

  it('0或負數DPI與出血位防錯', () => {
    const res = calcPaperSize(210, 297, -100, true, -5);
    expect(res.dpi).toBe(300);
    expect(res.bleedMm).toBe(0);
    expect(res.widthMm).toBe(210);
    expect(res.widthPx).toBe(2480);
  });
});
