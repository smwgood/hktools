import { describe, it, expect } from 'vitest';
import {
  calcVolumetricWeight,
  calcMultiParcelVolumetric,
  calcShippingFee,
  convertWeight,
  convertLength,
  applyChargeRounding,
  roundTo,
  buildVolumetricCopyText,
  buildVolumetricShareText,
} from './calc-volumetric-weight';

describe('calcVolumetricWeight', () => {
  it('體積重大過實重(/6000常見集運)', () => {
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
    expect(res.chargeableBeforeRoundKg).toBe(6);
    expect(res.basis).toBe('volumetric');
  });

  it('實重大過體積重(/5000快遞，支援lb輸入)', () => {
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

  it('自訂除數0、負數或NaN會報錯而唔會靜默用返/6000', () => {
    for (const badDiv of [0, -5000, Number.NaN]) {
      const res = calcVolumetricWeight({
        lengthCm: 40,
        widthCm: 30,
        heightCm: 30,
        actualWeight: 2,
        actualUnit: 'kg',
        divisor: badDiv,
      });
      expect(res.valid).toBe(false);
      expect(res.divisorError).toBeTruthy();
      expect(res.chargeableKg).toBe(0);
    }
  });

  it('尺寸清空(NaN)、0或負數會逐欄回報錯誤且唔會變0繼續計', () => {
    const res = calcVolumetricWeight({
      lengthCm: Number.NaN,
      widthCm: 0,
      heightCm: -10,
      actualWeight: 2,
      actualUnit: 'kg',
      divisor: 6000,
    });

    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeTruthy();
    expect(res.errors.width).toBeTruthy();
    expect(res.errors.height).toBeTruthy();
    expect(res.errors.weight).toBeUndefined();
    expect(res.chargeableKg).toBe(0);
  });

  it('實重負數或空白(NaN)會回報錯誤，0實重但有效尺寸仍可計體積重', () => {
    const negWeight = calcVolumetricWeight({
      lengthCm: 40,
      widthCm: 30,
      heightCm: 30,
      actualWeight: -1,
      actualUnit: 'kg',
      divisor: 6000,
    });
    expect(negWeight.valid).toBe(false);
    expect(negWeight.errors.weight).toBeTruthy();

    const zeroWeight = calcVolumetricWeight({
      lengthCm: 40,
      widthCm: 30,
      heightCm: 30,
      actualWeight: 0,
      actualUnit: 'kg',
      divisor: 6000,
    });
    expect(zeroWeight.valid).toBe(true);
    expect(zeroWeight.chargeableKg).toBe(6);
    expect(zeroWeight.basis).toBe('volumetric');
  });
});

describe('unit conversions without drift', () => {
  it('10 kg 轉 lb 為 22.05 lb，來回換算無漂移', () => {
    const lb = convertWeight(10, 'kg', 'lb');
    expect(roundTo(lb, 2)).toBe(22.05);
    const backKg = convertWeight(lb, 'lb', 'kg');
    expect(roundTo(backKg, 6)).toBe(10);
  });

  it('10 吋轉 cm 為 25.4 cm，來回換算無漂移', () => {
    const cm = convertLength(10, 'in', 'cm');
    expect(roundTo(cm, 2)).toBe(25.4);
    const backIn = convertLength(cm, 'cm', 'in');
    expect(roundTo(backIn, 6)).toBe(10);
  });
});

describe('applyChargeRounding', () => {
  it('支援唔進位、進位至0.5kg、進位至1kg三種模式', () => {
    expect(applyChargeRounding(2.12, 'none')).toBe(2.12);
    expect(applyChargeRounding(2.12, '0.5')).toBe(2.5);
    expect(applyChargeRounding(2.5, '0.5')).toBe(2.5);
    expect(applyChargeRounding(2.51, '0.5')).toBe(3);
    expect(applyChargeRounding(2.01, '1')).toBe(3);
    expect(applyChargeRounding(6, '1')).toBe(6);
    expect(applyChargeRounding(6.0, '0.5')).toBe(6);
  });
});

describe('calcMultiParcelVolumetric', () => {
  it('多件包裹逐件計費重並加總，同時回傳合併參考值', () => {
    const res = calcMultiParcelVolumetric({
      parcels: [
        { label: '包裹1', lengthCm: 40, widthCm: 30, heightCm: 30, actualWeightKg: 2 }, // vol 6, act 2 -> 6
        { label: '包裹2', lengthCm: 20, widthCm: 20, heightCm: 15, actualWeightKg: 3.1 }, // vol 1, act 3.1 -> 3.1
      ],
      divisor: 6000,
      rounding: '0.5',
    });

    expect(res.valid).toBe(true);
    expect(res.parcels).toHaveLength(2);
    expect(res.parcels[0].chargeableKg).toBe(6);
    expect(res.parcels[1].chargeableBeforeRoundKg).toBe(3.1);
    expect(res.parcels[1].chargeableKg).toBe(3.5);
    expect(res.totalActualKg).toBe(5.1);
    expect(res.totalVolumetricKg).toBe(7);
    expect(res.totalChargeableBeforeRoundKg).toBe(9.1);
    expect(res.totalChargeableKg).toBe(9.5);
    expect(res.mergedChargeableBeforeRoundKg).toBe(7);
  });

  it('其中一件包裹無效時整體valid為false', () => {
    const res = calcMultiParcelVolumetric({
      parcels: [
        { lengthCm: 40, widthCm: 30, heightCm: 30, actualWeightKg: 2 },
        { lengthCm: 0, widthCm: 20, heightCm: 15, actualWeightKg: 1 },
      ],
      divisor: 6000,
      rounding: 'none',
    });
    expect(res.valid).toBe(false);
    expect(res.parcels[0].valid).toBe(true);
    expect(res.parcels[1].valid).toBe(false);
    expect(res.parcels[1].errors.length).toBeTruthy();
  });
});

describe('calcShippingFee', () => {
  it('按每kg單價估算運費', () => {
    const fee = calcShippingFee(6.5, { mode: 'flat', ratePerKg: 20 });
    expect(fee.valid).toBe(true);
    expect(fee.hasFee).toBe(true);
    expect(fee.totalFee).toBe(130);
    expect(fee.summary).toContain('$130');
  });

  it('首重加續重估算運費', () => {
    const over = calcShippingFee(4.5, {
      mode: 'tiered',
      firstWeightKg: 1,
      firstWeightFee: 25,
      additionalRatePerKg: 10,
    });
    expect(over.valid).toBe(true);
    expect(over.hasFee).toBe(true);
    expect(over.totalFee).toBe(60);

    const under = calcShippingFee(0.5, {
      mode: 'tiered',
      firstWeightKg: 1,
      firstWeightFee: 25,
      additionalRatePerKg: 10,
    });
    expect(under.valid).toBe(true);
    expect(under.totalFee).toBe(25);
  });

  it('運費空白時唔報錯亦唔顯示', () => {
    const empty = calcShippingFee(5, { mode: 'flat', ratePerKg: null });
    expect(empty.valid).toBe(true);
    expect(empty.hasFee).toBe(false);
  });
});

describe('copy & share text format', () => {
  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = calcMultiParcelVolumetric({
      parcels: [{ lengthCm: 40, widthCm: 30, heightCm: 30, actualWeightKg: 2 }],
      divisor: 6000,
      rounding: '0.5',
      fee: { mode: 'flat', ratePerKg: 15 },
    });

    const copyText = buildVolumetricCopyText(res);
    expect(copyText).toContain('40x30x30cm');
    expect(copyText).toContain('/6000');
    expect(copyText).toContain('實重：2kg');
    expect(copyText).toContain('體積重：6kg');
    expect(copyText).toContain('進位前6kg');
    expect(copyText).toContain('$90');
    expect(copyText).not.toContain('852kit.com');
    expect(copyText).not.toContain('http');

    const shareText = buildVolumetricShareText(res);
    expect(shareText).toContain('集運/寄件體積重計數機');
    expect(shareText).toContain('https://www.852kit.com/tools/volumetric-weight/?utm_source=share&utm_medium=referral&utm_campaign=volumetric-weight');
    expect(shareText.match(/852kit\.com/g)?.length).toBe(1);
  });

  it('無效結果時複製與分享文字均為空字串', () => {
    const bad = calcMultiParcelVolumetric({
      parcels: [{ lengthCm: 0, widthCm: 30, heightCm: 30, actualWeightKg: 2 }],
      divisor: 6000,
      rounding: 'none',
    });
    expect(buildVolumetricCopyText(bad)).toBe('');
    expect(buildVolumetricShareText(bad)).toBe('');
  });
});
