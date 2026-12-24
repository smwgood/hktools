import { describe, it, expect } from 'vitest';
import { convertArea, convertLength, SQFT_PER_SQM, SQM_PER_PING } from './calc-area';

describe('calcArea', () => {
  it('1 平方米 = 10.7639104 平方呎（四捨五入至 2 位小數）', () => {
    const res = convertArea(1, 'sqm');
    expect(res).not.toBeNull();
    expect(res!.sqm).toBe(1);
    expect(res!.sqft).toBe(Math.round(SQFT_PER_SQM * 100) / 100);
    expect(res!.ping).toBe(Math.round((1 / SQM_PER_PING) * 100) / 100);
  });

  it('1 坪 = 3.305785 平方米', () => {
    const res = convertArea(1, 'ping');
    expect(res).not.toBeNull();
    expect(res!.sqm).toBe(3.31);
    expect(res!.sqft).toBe(35.58);
  });

  it('平方呎 500 呎雙向換算', () => {
    const res = convertArea(500, 'sqft');
    expect(res!.sqm).toBe(46.45);
    expect(res!.ping).toBe(14.05);
  });

  it('長度換算：1 呎 = 12 吋 = 30.48 cm = 0.305 m', () => {
    const res = convertLength(1, 'ft');
    expect(res).not.toBeNull();
    expect(res!.in).toBe(12);
    expect(res!.cm).toBe(30.48);
    expect(res!.m).toBe(0.305);

    const fromCm = convertLength(120, 'cm');
    expect(fromCm!.m).toBe(1.2);
    expect(fromCm!.in).toBe(47.24);
  });

  it('0 / 負數 / NaN 邊界處理', () => {
    expect(convertArea(0, 'sqft')).toEqual({ sqft: 0, sqm: 0, ping: 0 });
    expect(convertArea(-10, 'sqft')).toBeNull();
    expect(convertArea(Number.NaN, 'sqm')).toBeNull();
    expect(convertLength(-5, 'cm')).toBeNull();
    expect(convertLength(Number.NaN, 'in')).toBeNull();
  });
});
