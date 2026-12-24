import { describe, it, expect } from 'vitest';
import { calcJpPass } from './calc-jp-pass';

describe('calcJpPass', () => {
  it('單買貴過Pass時判定划算', () => {
    const res = calcJpPass({
      passPrice: 10000,
      passCurrency: 'jpy',
      jpyToHkdRate: 0.052,
      fares: [
        { id: '1', label: '去程', fareYen: 6500 },
        { id: '2', label: '回程', fareYen: 6500 },
      ],
    });
    expect(res.valid).toBe(true);
    expect(res.totalSingleYen).toBe(13000);
    expect(res.passCostYen).toBe(10000);
    expect(res.diffYen).toBe(3000);
    expect(res.diffHkd).toBe(156);
    expect(res.isWorthIt).toBe(true);
    expect(res.shortfallYen).toBe(0);
  });

  it('單買平過Pass時顯示差幾多回本(支援HKD輸入Pass)', () => {
    const res = calcJpPass({
      passPrice: 520,
      passCurrency: 'hkd',
      jpyToHkdRate: 0.052,
      fares: [{ id: '1', label: '單程', fareYen: 8000 }],
    });
    expect(res.passCostYen).toBe(10000);
    expect(res.diffYen).toBe(-2000);
    expect(res.isWorthIt).toBe(false);
    expect(res.shortfallYen).toBe(2000);
  });

  it('0或負數防錯', () => {
    const res = calcJpPass({
      passPrice: 0,
      passCurrency: 'jpy',
      jpyToHkdRate: -0.05,
      fares: [],
    });
    expect(res.valid).toBe(false);
    expect(res.diffYen).toBe(0);
  });
});
