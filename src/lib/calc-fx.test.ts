import { describe, it, expect } from 'vitest';
import {
  CURRENCIES,
  DEFAULT_RATES_TO_HKD,
  evaluateExpression,
  convertCurrency,
  formatCurrencyValue,
} from './calc-fx';

describe('calcFx', () => {
  it('雙向換算與自訂匯率即時生效', () => {
    expect(convertCurrency(10000, 0.052, 1)).toBe(520);
    expect(convertCurrency(520, 1, 0.052)).toBe(10000);
    expect(convertCurrency(10000, 0.05, 1)).toBe(500);
  });

  it('四則連續算式與百分比計算準確(含乘除優先次序)', () => {
    expect(evaluateExpression('1000+250×2').value).toBe(1500);
    expect(evaluateExpression('6000+4000-10%').value).toBe(9000);
    expect(evaluateExpression('1000÷4').value).toBe(250);
    expect(evaluateExpression('100+10%').value).toBe(110);
    expect(evaluateExpression('200-15%').value).toBe(170);
    expect(evaluateExpression('500+').value).toBe(500);
  });

  it('除以0、空值、0與負數邊界防錯', () => {
    const divZero = evaluateExpression('100÷0');
    expect(divZero.valid).toBe(false);
    expect(divZero.error).toContain('除以0');

    expect(evaluateExpression('').value).toBe(0);
    expect(evaluateExpression('0').value).toBe(0);
    expect(evaluateExpression('-50+20').value).toBe(-30);
    expect(evaluateExpression('12.3.4').valid).toBe(false);

    expect(convertCurrency(0, 0.052, 1)).toBe(0);
    expect(convertCurrency(100, 0, 1)).toBe(0);
    expect(convertCurrency(100, -1, 1)).toBe(0);
    expect(convertCurrency(-100, 0.052, 1)).toBe(-5.2);
    expect(formatCurrencyValue(1234.5)).toBe('1,234.50');
    expect(formatCurrencyValue(520)).toBe('520');
  });

  it('支援人民幣CNY與澳門幣MOP例子匯率換算', () => {
    const codes = CURRENCIES.map((c) => c.code);
    expect(codes).toContain('CNY');
    expect(codes).toContain('MOP');
    // 100 CNY * 1.08 = 108 HKD
    expect(convertCurrency(100, DEFAULT_RATES_TO_HKD.CNY, DEFAULT_RATES_TO_HKD.HKD)).toBe(108);
    // 100 MOP * 0.97 = 97 HKD
    expect(convertCurrency(100, DEFAULT_RATES_TO_HKD.MOP, DEFAULT_RATES_TO_HKD.HKD)).toBe(97);
    // 100 CNY -> MOP
    expect(convertCurrency(100, DEFAULT_RATES_TO_HKD.CNY, DEFAULT_RATES_TO_HKD.MOP)).toBe(111.34);
  });
});
