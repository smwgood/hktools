import { describe, it, expect } from 'vitest';
import { calcTunnelTolls } from './calc-hk-tunnel-toll';

describe('calcHkTunnelToll', () => {
  it('平日非繁忙 vs 繁忙收費準確', () => {
    const offPeak = calcTunnelTolls('private-car', 'weekday', '07:00');
    expect(offPeak.valid).toBe(true);
    expect(offPeak.tunnels.map((t) => t.toll)).toEqual([20, 20, 20]);
    expect(offPeak.maxDiff).toBe(0);

    const peak = calcTunnelTolls('private-car', 'weekday', '08:30');
    expect(peak.tunnels.map((t) => t.toll)).toEqual([60, 40, 40]);
    expect(peak.diffWhcVsCht).toBe(20);
    expect(peak.diffChtVsEhc).toBe(0);
    expect(peak.tunnels[0].period).toBe('peak');

    const normal = calcTunnelTolls('private-car', 'weekday', '12:00');
    expect(normal.tunnels.map((t) => t.toll)).toEqual([30, 30, 30]);
    expect(normal.tunnels[0].period).toBe('normal');
  });

  it('過渡時段每 2 分鐘逐級跳動', () => {
    const t1 = calcTunnelTolls('private-car', 'weekday', '07:30');
    expect(t1.tunnels[0].toll).toBe(22);
    expect(t1.tunnels[0].period).toBe('transition');

    const t2 = calcTunnelTolls('private-car', 'weekday', '07:32');
    expect(t2.tunnels[0].toll).toBe(24);
  });

  it('電單車為私家車 40%、星期日及公眾假期日間 $25', () => {
    const holidayDay = calcTunnelTolls('private-car', 'holiday', '14:00');
    expect(holidayDay.tunnels.map((t) => t.toll)).toEqual([25, 25, 25]);

    const motoPeak = calcTunnelTolls('motorcycle', 'weekday', '09:00');
    expect(motoPeak.tunnels.map((t) => t.toll)).toEqual([24, 16, 16]);
  });

  it('的士 $25 及商用車 $50 全日劃一', () => {
    const taxi = calcTunnelTolls('taxi', 'weekday', '09:00');
    expect(taxi.tunnels.map((t) => t.toll)).toEqual([25, 25, 25]);
    expect(taxi.tunnels[0].period).toBe('flat');

    const comm = calcTunnelTolls('commercial', 'holiday', '14:00');
    expect(comm.tunnels.map((t) => t.toll)).toEqual([50, 50, 50]);
  });
});
