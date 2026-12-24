import { describe, expect, it } from 'vitest';
import { calcListDiff } from './calc-list-diff';

describe('calcListDiff', () => {
  it('handles empty lists safely', () => {
    expect(calcListDiff('', '')).toEqual({
      both: [],
      onlyA: [],
      onlyB: [],
      countA: 0,
      countB: 0,
    });
  });

  it('handles identical lists with deduplication and case/trim options', () => {
    const res = calcListDiff('  Apple \nBanana\napple', 'APPLE\nbanana\n');
    expect(res.both).toEqual(['Apple', 'Banana']);
    expect(res.onlyA).toEqual([]);
    expect(res.onlyB).toEqual([]);
    expect(res.countA).toBe(2);
    expect(res.countB).toBe(2);
  });

  it('separates completely different lists accurately', () => {
    const res = calcListDiff('護照\n充電線', '遮\n外套', { ignoreCase: false, trimWhitespace: true });
    expect(res.both).toEqual([]);
    expect(res.onlyA).toEqual(['護照', '充電線']);
    expect(res.onlyB).toEqual(['遮', '外套']);
  });
});
