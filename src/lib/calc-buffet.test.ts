import { describe, it, expect } from 'vitest';
import { calcBuffet } from './calc-buffet';

describe('calcBuffet', () => {
  it('剛好回本判斷準確', () => {
    const res = calcBuffet({
      pricePerPerson: 500,
      people: 2,
      items: [
        { id: '1', name: '生蠔', unitPrice: 50, qty: 6 },
        { id: '2', name: '甜品', unitPrice: 100, qty: 2 },
      ],
    });
    expect(res.valid).toBe(true);
    expect(res.valuePerPerson).toBe(500);
    expect(res.gapPerPerson).toBe(0);
    expect(res.progressPercent).toBe(100);
    expect(res.isBreakEven).toBe(true);
    expect(res.totalBill).toBe(1000);
  });

  it('超出回本與未回本金額計算準確', () => {
    const profit = calcBuffet({
      pricePerPerson: 400,
      people: 1,
      items: [{ id: '1', name: '蟹腳', unitPrice: 100, qty: 5 }],
    });
    expect(profit.gapPerPerson).toBe(100);
    expect(profit.progressPercent).toBe(125);
    expect(profit.isBreakEven).toBe(true);

    const short = calcBuffet({
      pricePerPerson: 500,
      people: 1,
      items: [{ id: '1', name: '刺身', unitPrice: 100, qty: 3 }],
    });
    expect(short.gapPerPerson).toBe(-200);
    expect(short.progressPercent).toBe(60);
    expect(short.isBreakEven).toBe(false);
  });

  it('0或負數防錯', () => {
    const res = calcBuffet({
      pricePerPerson: 0,
      people: 0,
      items: [{ id: '1', name: '生蠔', unitPrice: -10, qty: 5 }],
    });
    expect(res.valid).toBe(false);
    expect(res.progressPercent).toBe(0);
    expect(Number.isNaN(res.totalEstimatedValue)).toBe(false);
  });
});
