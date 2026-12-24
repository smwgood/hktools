import { describe, it, expect } from 'vitest';
import { calcRoomSplit, buildRoomSplitSummary } from './calc-room-split';

describe('calcRoomSplit', () => {
  it('有人只住部分晚數及不同權重時按比例公平分攤', () => {
    const res = calcRoomSplit(3000, [
      { id: '1', name: '阿明', nights: 3, weight: 1 },
      { id: '2', name: '阿強', nights: 2, weight: 1 },
      { id: '3', name: '小童', nights: 2, weight: 0.5 },
    ]);
    // units: 3, 2, 1 => total 6 => $1500, $1000, $500
    expect(res.valid).toBe(true);
    expect(res.totalUnits).toBe(6);
    expect(res.shares.map((s) => s.shareAmount)).toEqual([1500, 1000, 500]);
    expect(res.sumCheck).toBe(3000);
  });

  it('總權重為0或0/負數總額防除零', () => {
    const zeroWeight = calcRoomSplit(2000, [
      { id: '1', name: 'A', nights: 0, weight: 1 },
      { id: '2', name: 'B', nights: 2, weight: 0 },
    ]);
    expect(zeroWeight.valid).toBe(false);
    expect(zeroWeight.sumCheck).toBe(0);

    const negTotal = calcRoomSplit(-500, [{ id: '1', name: 'A', nights: 2, weight: 1 }]);
    expect(negTotal.valid).toBe(false);
  });

  it('產生WhatsApp友好明細文字', () => {
    const res = calcRoomSplit(1000, [
      { id: '1', name: '阿明', nights: 1, weight: 1 },
      { id: '2', name: '阿強', nights: 1, weight: 1 },
    ]);
    const text = buildRoomSplitSummary(res);
    expect(text).toContain('夾酒店房錢明細');
    expect(text).toContain('阿明');
    expect(text).toContain('$500.00');
  });
});
