import { describe, it, expect } from 'vitest';
import { calcVolumetricWeight } from './calc-volumetric-weight';

describe('calcVolumetricWeight', () => {
  it('體積重大過實重（/6000 常見集運）', () => {
    const res = calcVolumetricWeight({
      lengthCm: 40,
      widthCm: 30,
      heightCm: 30,
      actualWeight: 2,
      actualUnit: 'kg',
      divisor: 6000,
    });

    expect(res.valid).toBe(true);
    expect(res.volumeCm3).toBe(36000);
    expect(res.volumetricKg).toBe(6);
    expect(res.actualKg).toBe(2);
    expect(res.chargeableKg).toBe(6);
    expect(res.basis).toBe('volumetric');
  });

  it('實重大過體積重（/5000 國際快遞，支援 lb 輸入）', () => {
    const res = calcVolumetricWeight({
      lengthCm: 20,
      widthCm: 20,
      heightCm: 10,
      actualWeight: 10,
      actualUnit: 'lb',
      divisor: 5000,
    });

    expect(res.valid).toBe(true);
    expect(res.volumetricKg).toBe(0.8);
    expect(res.actualLb).toBe(10);
    expect(res.actualKg).toBe(4.54);
    expect(res.chargeableKg).toBe(4.54);
    expect(res.basis).toBe('actual');
  });

  it('0 / 負數 / NaN 邊界處理', () => {
    const empty = calcVolumetricWeight({
      lengthCm: 0,
      widthCm: -10,
      heightCm: Number.NaN,
      actualWeight: 0,
      actualUnit: 'kg',
      divisor: 0,
    });
    expect(empty.valid).toBe(false);
    expect(empty.chargeableKg).toBe(0);
    expect(Number.isNaN(empty.volumetricKg)).toBe(false);
  });
});
