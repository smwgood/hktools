import { describe, it, expect } from 'vitest';
import {
  calcFinishTime,
  calcAveragePace,
  calcDistance,
  formatPace,
} from './calc-pace-finish';

describe('calcPaceFinish', () => {
  it('全馬 42.195km 配速 5:00/km → 3:30:59', () => {
    const res = calcFinishTime(42.195, 300);
    expect(res.valid).toBe(true);
    expect(res.formattedTime).toBe('3:30:59');
    expect(res.speedKmh).toBe(12);
    expect(res.splits[res.splits.length - 1].formattedTime).toBe('3:30:59');
  });

  it('單車 40km 1 小時 20 分 → 配速 2:00/km、時速 30 km/h', () => {
    const res = calcAveragePace(40, 4800);
    expect(res.valid).toBe(true);
    expect(res.formattedPace).toBe('2:00');
    expect(res.speedKmh).toBe(30);
  });

  it('已知配速 6:00/km ＋ 1 小時 → 10 km', () => {
    const res = calcDistance(360, 3600);
    expect(res.valid).toBe(true);
    expect(res.distanceKm).toBe(10);
    expect(res.speedKmh).toBe(10);
  });

  it('秒數接近 60 進位與 0／負數防錯', () => {
    expect(formatPace(359.7)).toBe('6:00');
    expect(calcFinishTime(0, 300).valid).toBe(false);
    expect(calcAveragePace(10, -500).valid).toBe(false);
    expect(calcDistance(0, 3600).valid).toBe(false);
  });
});
