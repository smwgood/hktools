import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  calcHotelCost,
  formatOrigCurrency,
  formatUkDate,
  getFixedFeeUnitLabel,
} from './calc-hotel-cost';

describe('calcHotelCost', () => {
  it('多晚連服務費、稅項與固定地方稅計算準確(向下相容舊欄位)', () => {
    const res = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 3,
      serviceFeePercent: 10,
      taxPercent: 10,
      fixedFeePerNight: 50,
    });
    // base=3000, service=300, tax=(3000+300)*10%=330, fixed=150 -> total=3780
    expect(res.valid).toBe(true);
    expect(res.rooms).toBe(1);
    expect(res.baseSubtotal).toBe(3000);
    expect(res.serviceFeeTotal).toBe(300);
    expect(res.taxTotal).toBe(330);
    expect(res.fixedFeeTotal).toBe(150);
    expect(res.grandTotal).toBe(3780);
    expect(res.perRoomTotal).toBe(3780);
    expect(res.avgPerNight).toBe(1260);
    expect(res.extraTotal).toBe(780);
  });

  it('多房計算輸出每房總額與全部房總額', () => {
    const res = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 2,
      rooms: 3,
      serviceFeePercent: 10,
      taxPercent: 10,
      fixedFeeAmount: 50,
      fixedFeeUnit: 'per_room_night',
    });
    // base=6000, service=600, tax=660, fixed=50*3*2=300 -> total=7560, perRoom=2520
    expect(res.valid).toBe(true);
    expect(res.baseSubtotal).toBe(6000);
    expect(res.serviceFeeTotal).toBe(600);
    expect(res.taxTotal).toBe(660);
    expect(res.fixedFeeTotal).toBe(300);
    expect(res.grandTotal).toBe(7560);
    expect(res.perRoomTotal).toBe(2520);
  });

  it('計稅基準切換:只按房費計稅 vs 房費加服務費計稅', () => {
    const plusSvc = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 1,
      rooms: 1,
      serviceFeePercent: 10,
      taxPercent: 10,
      taxBaseMode: 'room_plus_service',
      fixedFeeAmount: 100,
    });
    const roomOnly = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 1,
      rooms: 1,
      serviceFeePercent: 10,
      taxPercent: 10,
      taxBaseMode: 'room_only',
      fixedFeeAmount: 100,
    });
    expect(plusSvc.taxBaseAmount).toBe(1100);
    expect(plusSvc.taxTotal).toBe(110);
    expect(plusSvc.grandTotal).toBe(1310);

    expect(roomOnly.taxBaseAmount).toBe(1000);
    expect(roomOnly.taxTotal).toBe(100);
    expect(roomOnly.grandTotal).toBe(1300);
  });

  it('已包服務費/已包稅開關防止重複計稅', () => {
    const bothIncluded = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 2,
      rooms: 1,
      serviceFeePercent: 10,
      taxPercent: 10,
      serviceIncluded: true,
      taxIncluded: true,
      fixedFeeAmount: 50,
    });
    expect(bothIncluded.serviceFeeTotal).toBe(0);
    expect(bothIncluded.taxTotal).toBe(0);
    expect(bothIncluded.fixedFeeTotal).toBe(100);
    expect(bothIncluded.grandTotal).toBe(2100);

    const taxOnlyIncluded = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 1,
      rooms: 1,
      serviceFeePercent: 10,
      taxPercent: 10,
      serviceIncluded: false,
      taxIncluded: true,
      fixedFeeAmount: 0,
    });
    expect(taxOnlyIncluded.serviceFeeTotal).toBe(100);
    expect(taxOnlyIncluded.taxTotal).toBe(0);
    expect(taxOnlyIncluded.grandTotal).toBe(1100);
  });

  it('城市稅三種計費單位:每房每晚/每人每晚/每房每程', () => {
    const base = {
      baseRatePerNight: 1000,
      nights: 3,
      rooms: 2,
      serviceFeePercent: 0,
      taxPercent: 0,
      fixedFeeAmount: 100,
      guests: 4,
    };
    expect(calcHotelCost({ ...base, fixedFeeUnit: 'per_room_night' }).fixedFeeTotal).toBe(600);
    expect(calcHotelCost({ ...base, fixedFeeUnit: 'per_person_night' }).fixedFeeTotal).toBe(1200);
    expect(calcHotelCost({ ...base, fixedFeeUnit: 'per_room_stay' }).fixedFeeTotal).toBe(200);
    expect(getFixedFeeUnitLabel('per_room_night')).toBe('每房每晚');
    expect(getFixedFeeUnitLabel('per_person_night')).toBe('每人每晚');
    expect(getFixedFeeUnitLabel('per_room_stay')).toBe('每房每程');
  });

  it('外幣兌港幣及信用卡外幣手續費換算準確', () => {
    const res = calcHotelCost({
      baseRatePerNight: 10000,
      nights: 2,
      rooms: 2,
      serviceFeePercent: 0,
      taxPercent: 10,
      fixedFeeAmount: 200,
      fixedFeeUnit: 'per_room_night',
      currencyCode: 'JPY',
      fxRate: 0.052,
      cardFeePercent: 1.95,
    });
    // base=40000, tax=4000, fixed=800 -> grand=44800 JPY
    expect(res.hasFxConversion).toBe(true);
    expect(res.currencyCode).toBe('JPY');
    expect(res.grandTotal).toBe(44800);
    // 44800 * 0.052 = 2329.60 HK$
    expect(res.hkdBeforeCardFee).toBe(2329.6);
    // 2329.60 * 0.0195 = 45.43 HK$
    expect(res.cardFeeHkd).toBe(45.43);
    expect(res.grandTotalHkd).toBe(2375.03);
    expect(res.perRoomTotalHkd).toBe(1187.52);
  });

  it('取消罰金與付款拆分(預付/到店再付/按金獨立不入總額)', () => {
    const firstNight = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 3,
      rooms: 2,
      serviceFeePercent: 10,
      taxPercent: 10,
      fixedFeeAmount: 50,
      fixedFeeUnit: 'per_room_night',
      cancelPenaltyType: 'first_night',
      prepaidAmount: 2000,
      depositAmount: 500,
    });
    // 1 night across 2 rooms: base=2000, svc=200, tax=220, fixed=100 -> 2520
    expect(firstNight.cancelPenaltyAmount).toBe(2520);
    // total=7560, prepaid=2000 -> payAtHotel=5560, deposit=500 (not added to grandTotal)
    expect(firstNight.grandTotal).toBe(7560);
    expect(firstNight.payAtHotelAmount).toBe(5560);
    expect(firstNight.depositAmount).toBe(500);
    expect(firstNight.prepaidExceedsTotal).toBe(false);

    const pct = calcHotelCost({
      baseRatePerNight: 1000,
      nights: 2,
      rooms: 1,
      serviceFeePercent: 0,
      taxPercent: 0,
      fixedFeeAmount: 0,
      cancelPenaltyType: 'percent',
      cancelPenaltyPercent: 50,
      prepaidAmount: 2500,
    });
    expect(pct.cancelPenaltyAmount).toBe(1000);
    expect(pct.payAtHotelAmount).toBe(0);
    expect(pct.prepaidExceedsTotal).toBe(true);
  });

  it('0%稅率與服務費及0/負數防錯', () => {
    const zero = calcHotelCost({
      baseRatePerNight: 800,
      nights: 2,
      serviceFeePercent: 0,
      taxPercent: 0,
      fixedFeeAmount: 0,
    });
    expect(zero.grandTotal).toBe(1600);
    expect(zero.avgPerNight).toBe(800);
    expect(zero.extraTotal).toBe(0);

    expect(
      calcHotelCost({ baseRatePerNight: 0, nights: 2, serviceFeePercent: 10, taxPercent: 10 })
        .valid,
    ).toBe(false);
    expect(
      calcHotelCost({ baseRatePerNight: 1000, nights: -1, serviceFeePercent: 10, taxPercent: 10 })
        .valid,
    ).toBe(false);
    expect(
      calcHotelCost({
        baseRatePerNight: 1000,
        nights: 2,
        rooms: 0,
        serviceFeePercent: 10,
        taxPercent: 10,
      }).valid,
    ).toBe(false);
  });

  it('日期及貨幣格式化輔助函式', () => {
    expect(formatUkDate('2026-12-27')).toBe('27/12/2026');
    expect(formatOrigCurrency(44800, 'JPY')).toBe('JPY 44,800');
    expect(formatOrigCurrency(123.5, 'USD')).toBe('USD 123.50');
    expect(formatOrigCurrency(1000, 'HKD')).toBe('HK$1,000.00');
  });

  it('hotel-cost-calc與room-split-calc互相連結且無hotel-split死連結', () => {
    const hc = readFileSync(resolve(process.cwd(), 'src/pages/tools/hotel-cost-calc.astro'), 'utf8');
    const rs = readFileSync(resolve(process.cwd(), 'src/pages/tools/room-split-calc.astro'), 'utf8');
    expect(hc).toContain('多人夾錢？把總額帶去攤分');
    expect(hc).toContain('/tools/room-split-calc/');
    expect(hc).toContain("splitLink.href = `/tools/room-split-calc/?total=");
    expect(hc).not.toContain('hotel-split');
    expect(rs).not.toContain('hotel-split');
    expect(hc).toContain("relatedToolIds={['room-split-calc', 'trip-budget', 'world-clock', 'fx-calc']}");
    expect(rs).toContain('未連稅？先計實付總額');
    expect(rs).toContain('/tools/hotel-cost-calc/');
    expect(rs).toContain("relatedToolIds={['hotel-cost-calc', 'trip-budget', 'split-bill', 'world-clock']}");
  });
});
