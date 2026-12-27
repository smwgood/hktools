import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  SUITCASE_INCH_PRESETS,
  calcTripWeight,
  checkBaggage,
  checkMultiBags,
} from './calc-baggage-check';

describe('calcBaggageCheck', () => {
  it('剛好達上限應該通過並顯示餘量為0', () => {
    const res = checkBaggage({
      lengthCm: 56,
      widthCm: 36,
      heightCm: 23,
      weightKg: 7,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });

    expect(res.valid).toBe(true);
    expect(res.incomplete).toBe(false);
    expect(res.sumCm).toBe(115);
    expect(res.remainSumCm).toBe(0);
    expect(res.remainWeightKg).toBe(0);
    expect(res.passed).toBe(true);
    expect(res.issues).toEqual([]);
  });

  it('只填重量已超重時即時提示超重，唔當等待輸入', () => {
    const res = checkBaggage({
      lengthCm: 0,
      widthCm: 0,
      heightCm: 0,
      weightKg: 9.5,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });

    expect(res.valid).toBe(true);
    expect(res.incomplete).toBe(true);
    expect(res.passed).toBe(false);
    expect(res.overWeightKg).toBe(2.5);
    expect(res.remainWeightKg).toBe(-2.5);
    expect(res.issues.some((i) => i.includes('超重2.5kg'))).toBe(true);
  });

  it('超出三邊和時標示超出數值同負餘量', () => {
    const res = checkBaggage({
      lengthCm: 75,
      widthCm: 55,
      heightCm: 33,
      weightKg: 18,
      maxL: 0,
      maxW: 0,
      maxH: 0,
      maxSumCm: 158,
      maxWeightKg: 20,
    });

    expect(res.sumCm).toBe(163);
    expect(res.passed).toBe(false);
    expect(res.overSumCm).toBe(5);
    expect(res.remainSumCm).toBe(-5);
    expect(res.remainWeightKg).toBe(2);
  });

  it('去程/回程預留戰利品與加購參考價計算正確', () => {
    const ok = calcTripWeight({
      emptyCaseKg: 3.5,
      outboundItemsKg: 9.5,
      souvenirReserveKg: 5,
      maxWeightKg: 20,
    });
    expect(ok.valid).toBe(true);
    expect(ok.outboundTotalKg).toBe(13);
    expect(ok.returnTotalKg).toBe(18);
    expect(ok.returnRemainKg).toBe(2);
    expect(ok.needExtraKg).toBe(0);

    const over = calcTripWeight({
      emptyCaseKg: 4,
      outboundItemsKg: 12,
      souvenirReserveKg: 6.5,
      maxWeightKg: 20,
      extraFeePerKg: 100,
    });
    expect(over.needExtraKg).toBe(2.5);
    expect(over.estExtraFee).toBe(300); // ceil(2.5) * 100
  });

  it('多件行李分開判斷合計同單件(合計合格唔代表每件合格)', () => {
    const res = checkMultiBags(
      [
        { id: '1', kind: 'checked', qty: 1, lengthCm: 80, widthCm: 50, heightCm: 35, weightKg: 18 },
        { id: '2', kind: 'shopping', qty: 1, lengthCm: 30, widthCm: 20, heightCm: 10, weightKg: 3 },
      ],
      158,
      20,
      25
    );
    expect(res.totalPieces).toBe(2);
    expect(res.totalWeightKg).toBe(21);
    expect(res.totalPassed).toBe(true);
    expect(res.allItemsPassed).toBe(false);
    expect(res.itemResults[0].issues[0]).toContain('三邊和超7cm');
  });

  it('吋數預設齊全及頁面包含自訂上限、相關工具連結', () => {
    expect(SUITCASE_INCH_PRESETS.map((p) => p.inch)).toEqual([20, 24, 28]);
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/baggage-check.astro'), 'utf8');
    expect(page).toContain('world-clock');
    expect(page).toContain('trip-budget');
    expect(page).toContain('hotel-cost-calc');
    expect(page).toContain('volumetric-weight');
    expect(page).toContain("presetEl.value = 'custom'");
    expect(page).toContain('通用行李參考預設');
    expect(page).toContain("qInp.dataset.stepper = '1'");
  });

  it('0 或負數防錯', () => {
    const empty = checkBaggage({
      lengthCm: 0,
      widthCm: -10,
      heightCm: Number.NaN,
      weightKg: 0,
      maxL: 56,
      maxW: 36,
      maxH: 23,
      maxSumCm: 115,
      maxWeightKg: 7,
    });
    expect(empty.valid).toBe(false);
    expect(empty.sumCm).toBe(0);
    expect(empty.overWeightKg).toBe(0);
  });
});
