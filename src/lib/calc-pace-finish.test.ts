import { describe, it, expect } from 'vitest';
import { calcPaceFinish, formatPace, formatDuration } from './calc-pace-finish';

describe('calcPaceFinish', () => {
  it('已知距離＋配速計完賽時間（全馬 42.195km @ 5:00/km）', () => {
    const res = calcPaceFinish('find-time', 42.195, 0, 300);
    expect(res.valid).toBe(true);
    expect(res.totalSeconds).toBe(12659);
    expect(res.formattedTime).toBe('3:30:59');
    expect(res.speedKmh).toBe(12);
    expect(res.splits.length).toBe(5);
  });

  it('已知距離＋完賽時間計平均配速（10K 50:00）', () => {
    const res = calcPaceFinish('find-pace', 10, 3000, 0);
    expect(res.valid).toBe(true);
    expect(res.formattedPace).toBe('5:00');
    expect(res.speedKmh).toBe(12);
  });

  it('已知配速＋時間計可完成距離（6:00/km 跑 1 小時 = 10km）', () => {
    const res = calcPaceFinish('find-distance', 0, 3600, 360);
    expect(res.valid).toBe(true);
    expect(res.distanceKm).toBe(10);
  });

  it('0／負數防錯與秒數進位處理', () => {
    expect(calcPaceFinish('find-time', 0, 0, 300).valid).toBe(false);
    expect(calcPaceFinish('find-pace', -10, 3000, 0).valid).toBe(false);
    expect(calcPaceFinish('find-distance', 0, 0, 300).valid).toBe(false);
    expect(formatPace(299.6)).toBe('5:00');
    expect(formatDuration(3600)).toBe('1:00:00');
  });
});
