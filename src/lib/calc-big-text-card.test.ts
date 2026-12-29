import { describe, expect, it } from 'vitest';
import {
  BTC_FONT_MAX,
  BTC_FONT_MIN,
  DEFAULT_QUICK_PHRASES,
  addCustomPhrase,
  clampFontSize,
  getBigTextToolShareText,
  parseStoredPhrases,
  removeCustomPhrase,
} from './calc-big-text-card';

describe('calc-big-text-card', () => {
  it('contains exact 11 required HK quick phrases in order and excludes unsafe transit phrases', () => {
    expect(DEFAULT_QUICK_PHRASES).toEqual([
      '唔該，我聽唔到，請寫低俾我睇。',
      '唔該借借。',
      '唔該去呢個地址。',
      '唔該，呢度停車。',
      '唔該，呢個站點去？',
      '我想食呢個，唔該。',
      '唔該埋單。',
      '我唔舒服，想睇醫生。',
      '我係嚟覆診嘅。',
      '唔該幫我打電話俾屋企人。',
      '多謝你。',
    ]);
    expect(DEFAULT_QUICK_PHRASES).toHaveLength(11);
    const joined = DEFAULT_QUICK_PHRASES.join('\n');
    expect(joined).not.toContain('有落，唔該');
    expect(joined).not.toContain('小巴有落');
    expect(joined).not.toContain('呢度落車');
  });

  it('clamps font size cleanly within bounds', () => {
    expect(clampFontSize(BTC_FONT_MIN, -20)).toBe(BTC_FONT_MIN);
    expect(clampFontSize(BTC_FONT_MAX, 50)).toBe(BTC_FONT_MAX);
    expect(clampFontSize(56, 12)).toBe(68);
    expect(clampFontSize(56, -12)).toBe(44);
  });

  it('adds, deduplicates, parses, and removes custom phrases', () => {
    const empty = addCustomPhrase([], '   ');
    expect(empty.added).toBe(false);

    const added1 = addCustomPhrase([], '唔該幫我拎一枝水。');
    expect(added1.added).toBe(true);
    expect(added1.list).toEqual(['唔該幫我拎一枝水。']);

    const dup = addCustomPhrase(added1.list, '唔該幫我拎一枝水。');
    expect(dup.added).toBe(false);

    const added2 = addCustomPhrase(added1.list, '我要去洗手間。');
    expect(added2.list).toEqual(['我要去洗手間。', '唔該幫我拎一枝水。']);

    const removed = removeCustomPhrase(added2.list, 0);
    expect(removed).toEqual(['唔該幫我拎一枝水。']);

    expect(parseStoredPhrases(JSON.stringify(added2.list))).toEqual(added2.list);
    expect(parseStoredPhrases('bad-json')).toEqual([]);
  });

  it('tool-only share text never leaks user text and includes tool URL', () => {
    const txt = getBigTextToolShareText();
    expect(txt).toContain('https://www.852kit.com/tools/big-text-card/');
    expect(txt).not.toContain('屋企人');
  });
});
