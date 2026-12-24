import { describe, it, expect } from 'vitest';
import { calcActivityPass } from './calc-activity-pass';

describe('calcActivityPass', () => {
  it('套票較平時計算慳額與%', () => {
    const res = calcActivityPass({
      passPrice: 400,
      tickets: [
        { id: '1', name: '景點A', price: 200 },
        { id: '2', name: '景點B', price: 300 },
      ],
    });
    expect(res.valid).toBe(true);
    expect(res.singleTotal).toBe(500);
    expect(res.diff).toBe(100);
    expect(res.savePercent).toBe(20);
    expect(res.isPassCheaper).toBe(true);
  });

  it('單買較平時顯示負數差額', () => {
    const res = calcActivityPass({
      passPrice: 500,
      tickets: [
        { id: '1', name: '景點A', price: 180 },
        { id: '2', name: '景點B', price: 220 },
      ],
    });
    expect(res.singleTotal).toBe(400);
    expect(res.diff).toBe(-100);
    expect(res.isPassCheaper).toBe(false);
  });

  it('0或負數防錯', () => {
    const res = calcActivityPass({
      passPrice: 0,
      tickets: [{ id: '1', name: '景點A', price: -50 }],
    });
    expect(res.valid).toBe(false);
    expect(res.singleTotal).toBe(0);
    expect(res.savePercent).toBe(0);
  });
});
