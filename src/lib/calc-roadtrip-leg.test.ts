import { describe, it, expect } from 'vitest';
import { calcRoadtripSchedule, buildRoadtripText } from './calc-roadtrip-leg';

describe('calcRoadtripLeg', () => {
  it('正常串聯到達與離開時間', () => {
    const res = calcRoadtripSchedule('09:00', [
      { id: '1', name: '出發', stayMinutes: 0, driveToNextMinutes: 30 },
      { id: '2', name: '景點A', stayMinutes: 60, driveToNextMinutes: 0 },
    ]);
    expect(res.valid).toBe(true);
    expect(res.stops[0].arriveTime).toBe('09:00');
    expect(res.stops[1].arriveTime).toBe('09:30');
    expect(res.stops[1].departTime).toBe('10:30');
    expect(res.endTime).toBe('10:30');
    expect(res.totalMinutes).toBe(90);
  });

  it('跨午夜時間自動標示翌日', () => {
    const res = calcRoadtripSchedule('23:00', [
      { id: '1', name: '出發', stayMinutes: 30, driveToNextMinutes: 45 },
      { id: '2', name: '目的地', stayMinutes: 60, driveToNextMinutes: 0 },
    ]);
    expect(res.stops[1].arriveTime).toBe('00:15');
    expect(res.stops[1].arriveNextDay).toBe(true);
    expect(res.stops[1].departTime).toBe('01:15');
    expect(res.endNextDay).toBe(true);
  });

  it('空清單與0分鐘停留防錯', () => {
    expect(calcRoadtripSchedule('09:00', []).valid).toBe(false);
    expect(calcRoadtripSchedule('invalid', [{ id: '1', name: 'A', stayMinutes: 0, driveToNextMinutes: 0 }]).valid).toBe(false);

    const zero = calcRoadtripSchedule('10:00', [
      { id: '1', name: '快閃', stayMinutes: 0, driveToNextMinutes: 0 },
    ]);
    expect(zero.valid).toBe(true);
    expect(zero.totalMinutes).toBe(0);
    expect(buildRoadtripText('10:00', zero)).toContain('快閃');
  });
});
