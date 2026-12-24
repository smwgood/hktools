import { describe, it, expect } from 'vitest';
import { calcHotelCost } from './calc-hotel-cost';

describe('calcHotelCost', () => {
  it('多晚連服務費、稅項與固定地方稅計算準確', () => {
    const res = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 3,
      serviceFeePercent: 10,
      taxPercent: 10,
      fixedFeePerNight: 50,
    });
    // base=3000, service=300, tax=(3000+300)*10%=330, fixed=150 -> total=3780
    expect(res.valid).toBe(true);
    expect(res.baseSubtotal).toBe(3000);
    expect(res.serviceFeeTotal).toBe(300);
    expect(res.taxTotal).toBe(330);
    expect(res.fixedFeeTotal).toBe(150);
    expect(res.grandTotal).toBe(3780);
    expect(res.avgPerNight).toBe(1260);
    expect(res.extraTotal).toBe(780);
  });

  it('0%稅率與服務費正常計算', () => {
    const res = calcHotelCost({
      baseRatePerNight: 800,
      nights: 2,
      serviceFeePercent: 0,
      taxPercent: 0,
      fixedFeePerNight: 0,
    });
    expect(res.grandTotal).toBe(1600);
    expect(res.avgPerNight).toBe(800);
    expect(res.extraTotal).toBe(0);
  });

  it('0或負數防錯', () => {
    expect(
      calcHotelCost({
        baseRatePerNight: 0,
        nights: 2,
        serviceFeePercent: 10,
        taxPercent: 10,
        fixedFeePerNight: 0,
      }).valid
    ).toBe(false);
    expect(
      calcHotelCost({
        baseRatePerNight: 1000,
        nights: -1,
        serviceFeePercent: 10,
        taxPercent: 10,
        fixedFeePerNight: 0,
      }).valid
    ).toBe(false);
  });
});
