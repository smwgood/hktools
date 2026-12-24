import { describe, expect, it } from 'vitest';
import {
  countChars,
  fullWidthToHalfWidth,
  mergeLinesToParagraph,
  toLowerCaseText,
  toSentenceCaseText,
  toTitleCaseText,
  toUpperCaseText,
  trimAndCollapseBlankLines,
} from './calc-text-format';

describe('calc-text-format', () => {
  it('handles empty string safely', () => {
    expect(countChars('')).toEqual({ total: 0, noSpaces: 0 });
    expect(fullWidthToHalfWidth('')).toBe('');
    expect(trimAndCollapseBlankLines('')).toBe('');
    expect(mergeLinesToParagraph('')).toBe('');
    expect(toTitleCaseText('')).toBe('');
    expect(toSentenceCaseText('')).toBe('');
  });

  it('converts full-width ASCII and spaces while preserving Chinese characters', () => {
    expect(fullWidthToHalfWidth('ＨＫＴ　１２３４（測試）')).toBe('HKT 1234(測試)');
  });

  it('trims lines and collapses consecutive blank lines', () => {
    const input = '  第一行  \n\n\n   第二行   \r\n\r\n\n第三行  \n\n';
    expect(trimAndCollapseBlankLines(input)).toBe('第一行\n\n第二行\n\n第三行');
  });

  it('merges lines to paragraph with smart spacing', () => {
    expect(mergeLinesToParagraph('Hello\nworld\n\n中文第一句\n第二句')).toBe('Hello world中文第一句第二句');
  });

  it('transforms English casing cleanly', () => {
    expect(toUpperCaseText('hk tools')).toBe('HK TOOLS');
    expect(toLowerCaseText('HK TOOLS')).toBe('hk tools');
    expect(toTitleCaseText('hello WORLD from hk')).toBe('Hello World From Hk');
    expect(toSentenceCaseText('hELLO world. tHIS IS a TEST!\nnew line.')).toBe(
      'Hello world. This is a test!\nNew line.'
    );
  });
});
