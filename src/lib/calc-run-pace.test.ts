import { describe, it, expect } from 'vitest';
import {
  calcPaceFromTime,
  calcTimeFromPace,
  formatDuration,
  formatPace,
  toTotalSeconds,
} from './calc-run-pace';

describe('calcRunPace', () => {
  it('10K 50 分鐘 → 配速 5:00/km、時速 12 km/h', () => {
    const secs = toTotalSeconds(0, 50, 0);
    const res = calcPaceFromTime(10, secs);

    expect(res.formattedPace).toBe('5:00');
    expect(res.speedKmh).toBe(12);
    expect(res.formattedTime).toBe('50:00');
    expect(res.splits.length).toBe(4);
    expect(res.splits[0].formattedTime).toBe('25:00');
  });

  it('已知配速 6:00/km 跑全馬 42.195km', () => {
    const res = calcTimeFromPace(42.195, 360);
    expect(res.formattedPace).toBe('6:00');
    expect(res.speedKmh).toBe(10);
    expect(res.totalSeconds).toBe(15190);
    expect(res.formattedTime).toBe('4:13:10');
  });

  it('秒數接近 60 時正確進位分鐘（例如 299.6 秒 → 5:00）', () => {
    expect(formatPace(299.6)).toBe('5:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('空值／0／負數邊界處理', () => {
    const zeroDist = calcPaceFromTime(0, 1800);
    expect(zeroDist.paceSecondsPerKm).toBe(0);
    expect(zeroDist.speedKmh).toBe(0);
    expect(zeroDist.splits).toEqual([]);

    const negPace = calcTimeFromPace(10, -300);
    expect(negPace.totalSeconds).toBe(0);
    expect(negPace.formattedTime).toBe('00:00');

    const nanTime = calcPaceFromTime(Number.NaN, Number.NaN);
    expect(nanTime.formattedPace).toBe('0:00');
  });
});
