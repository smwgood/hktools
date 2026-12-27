import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  addSubtractFeetInch,
  buildMasterMessage,
  cmToFeetInch,
  feetInchToCm,
  mToFeetInch,
  mmToFeetInch,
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
    expect(res.mm).toBeCloseTo(1790.7, 1);
    expect(res.m).toBeCloseTo(1.7907, 4);
    expect(res.fractionText).toBe(`5' 10 1/2"`);

    const back = cmToFeetInch(res.cm);
    expect(back.valid).toBe(true);
    expect(back.fractionText).toBe(`5' 10 1/2"`);
  });

  it('mm/cm/m同步與來回換算唔漂移', () => {
    const fromMm = mmToFeetInch(1520, 16);
    const fromCm = cmToFeetInch(152, 16);
    const fromM = mToFeetInch(1.52, 16);
    expect(fromMm.cm).toBe(152);
    expect(fromCm.mm).toBe(1520);
    expect(fromM.cm).toBe(152);
    expect(fromMm.fractionText).toBe(fromCm.fractionText);
    expect(fromCm.fractionText).toBe(fromM.fractionText);
  });

  it('精度1/8、1/16、1/32吋與約數誤差', () => {
    const p8 = cmToFeetInch(60, 8);
    const p16 = cmToFeetInch(60, 16);
    const p32 = cmToFeetInch(60, 32);
    expect(p8.precisionDenom).toBe(8);
    expect(p16.precisionDenom).toBe(16);
    expect(p32.precisionDenom).toBe(32);
    expect(Math.abs(p32.errorMm)).toBeLessThanOrEqual(Math.abs(p8.errorMm) + 0.01);
  });

  it('WhatsApp傳師傅格式', () => {
    const msg = buildMasterMessage({
      itemName: '衣櫃',
      lengthCm: 120,
      widthCm: 60,
      heightCm: 240,
      precisionDenom: 16,
    });
    expect(msg).toContain('衣櫃');
    expect(msg).toContain('長120cm');
    expect(msg).toContain('闊/深60cm');
    expect(msg).toContain('高240cm');
    expect(msg).toContain('現場覆尺為準');
  });

  it('adds and subtracts feet-inch dimensions', () => {
    const sum = addSubtractFeetInch(2, '6 3/4', 'add', 1, '7 1/2');
    expect(sum.fractionText).toBe(`4' 2 1/4"`);
    const diff = addSubtractFeetInch(1, '2', 'sub', 3, '5');
    expect(diff.totalInches).toBe(0);
  });

  it('頁面無公分殘留且相關工具正確', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/feet-inch-calc.astro'), 'utf8');
    expect(page).not.toContain('公分');
    expect(page).toContain('厘米');
    expect(page).toContain("relatedToolIds={['furniture-lift-check', 'area-converter', 'paint-tile', 'moving-box-calc']}");
  });
});
