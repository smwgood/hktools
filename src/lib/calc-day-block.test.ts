import { describe, expect, it } from 'vitest';
import { analyzeDayBlocks, buildDayBlockText } from './calc-day-block';

describe('analyzeDayBlocks', () => {
  it('flags invalid blocks where end <= start', () => {
    const res = analyzeDayBlocks([
      { id: 'bad1', label: '錯時段', start: '14:00', end: '13:00', category: 'work' },
      { id: 'bad2', label: '零時段', start: '10:00', end: '10:00', category: 'rest' },
    ]);
    expect(res.invalidIds).toEqual(['bad1', 'bad2']);
    expect(res.blocks).toEqual([]);
  });

  it('detects overlapping blocks accurately', () => {
    const res = analyzeDayBlocks([
      { id: 'a', label: '開會A', start: '09:00', end: '11:00', category: 'work' },
      { id: 'b', label: '開會B', start: '10:30', end: '12:00', category: 'work' },
    ]);
    expect(res.overlapPairs).toEqual([['a', 'b']]);
    expect(res.blocks[0].hasOverlap).toBe(true);
    expect(res.blocks[1].hasOverlap).toBe(true);
    expect(res.totalScheduledMin).toBe(180);
  });

  it('calculates free slots and builds text summary', () => {
    const res = analyzeDayBlocks([
      { id: '1', label: '工作', start: '09:00', end: '12:00', category: 'work' },
      { id: '2', label: '行山', start: '13:30', end: '15:00', category: 'life' },
    ]);
    expect(res.overlapPairs).toEqual([]);
    expect(res.freeSlots).toEqual([{ start: '12:00', end: '13:30', durationMin: 90 }]);
    expect(res.totalFreeMin).toBe(90);
    expect(res.byCategory.work).toBe(180);
    expect(res.byCategory.life).toBe(90);

    const text = buildDayBlockText(res);
    expect(text).toContain('09:00-12:00｜[工作]工作(180分鐘)');
    expect(text).toContain('12:00-13:30｜空檔(90分鐘)');
  });
});
