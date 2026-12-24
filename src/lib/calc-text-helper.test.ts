import { describe, it, expect } from 'vitest';
import { numberToTraditionalChineseMoney, getTextStats } from './calc-text-helper';

describe('calcTextHelper', () => {
  it('轉換 0 元、整數元及有角有分金額', () => {
    expect(numberToTraditionalChineseMoney(0)).toBe('港幣零元整');
    expect(numberToTraditionalChineseMoney(1234.56)).toBe('港幣壹仟貳佰參拾肆元伍角陸分');
    expect(numberToTraditionalChineseMoney(500)).toBe('港幣伍佰元整');
    expect(numberToTraditionalChineseMoney(10.5)).toBe('港幣拾元伍角整'.replace('港幣拾', '港幣壹拾'));
    expect(numberToTraditionalChineseMoney(0.05)).toBe('港幣零元零伍分');
  });

  it('支援超過萬／億位大額數字', () => {
    expect(numberToTraditionalChineseMoney(10000)).toBe('港幣壹萬元整');
    expect(numberToTraditionalChineseMoney(100000000)).toBe('港幣壹億元整');
    expect(numberToTraditionalChineseMoney(100020030)).toBe('港幣壹億零貳萬零參拾元整');
  });

  it('統計中文字數、英文字母數、總字元及行數（含空字串）', () => {
    expect(getTextStats('')).toEqual({
      totalChars: 0,
      noSpaceChars: 0,
      chineseChars: 0,
      englishLetters: 0,
      englishWords: 0,
      lines: 0,
    });

    const stats = getTextStats('香港工具站 hktools\n第二行');
    expect(stats.chineseChars).toBe(8);
    expect(stats.englishLetters).toBe(7);
    expect(stats.englishWords).toBe(1);
    expect(stats.lines).toBe(2);
    expect(stats.totalChars).toBe(17);
  });
});
