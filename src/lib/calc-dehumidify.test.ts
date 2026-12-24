import { describe, it, expect } from 'vitest';
import {
  convertDehumidifyRate,
  calcTankFillTime,
  DEFAULT_CONVERSION_RATIO,
} from './calc-dehumidify';

describe('calcDehumidify', () => {
  it('廠標轉能源標籤標準與雙向換算', () => {
    const toEmsd = convertDehumidifyRate({
      value: 25,
      from: 'manufacturer',
      ratio: DEFAULT_CONVERSION_RATIO,
    });
    expect(toEmsd.valid).toBe(true);
    expect(toEmsd.manufacturerLpd).toBe(25);
    expect(toEmsd.emsdLpd).toBe(14);

    const toMfg = convertDehumidifyRate({
      value: 14,
      from: 'emsd',
      ratio: DEFAULT_CONVERSION_RATIO,
    });
    expect(toMfg.valid).toBe(true);
    expect(toMfg.manufacturerLpd).toBe(25);
  });

  it('計算水箱滿水時間（L/日 與 L/小時）', () => {
    const perDay = calcTankFillTime({
      tankLiters: 4,
      rate: 16,
      rateUnit: 'l-per-day',
    });
    expect(perDay.valid).toBe(true);
    expect(perDay.hoursToFull).toBe(6);
    expect(perDay.dailyLiters).toBe(16);
    expect(perDay.fillsPerDay).toBe(4);

    const perHour = calcTankFillTime({
      tankLiters: 5,
      rate: 0.5,
      rateUnit: 'l-per-hour',
    });
    expect(perHour.hoursToFull).toBe(10);
    expect(perHour.dailyLiters).toBe(12);
  });

  it('0 或負數防錯與除零保護', () => {
    expect(
      convertDehumidifyRate({ value: 0, from: 'manufacturer', ratio: 0.56 }).valid
    ).toBe(false);
    expect(
      convertDehumidifyRate({ value: -10, from: 'emsd', ratio: 0 }).valid
    ).toBe(false);
    expect(
      calcTankFillTime({ tankLiters: 0, rate: 10, rateUnit: 'l-per-day' }).valid
    ).toBe(false);
    expect(
      calcTankFillTime({ tankLiters: 4, rate: 0, rateUnit: 'l-per-hour' }).valid
    ).toBe(false);
  });
});
