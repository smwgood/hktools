import { describe, expect, it } from 'vitest';
import {
  checkFurnitureLift,
  cmToInch,
  formatLength,
  formatSignedMargin,
  inchToCm,
} from './calc-furniture-lift';

describe('calc-furniture-lift acceptance tests', () => {
  it('1. 梳化200×90×85、內籠140×150×230、𨋢門90×210、不連包裝、唔填大門 → 僅僅入到，最窄餘裕5cm', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 90,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('tight');
    expect(res.best?.heightAxis).toBe('length');
    expect(res.best?.orientW).toBe(85);
    expect(res.best?.orientD).toBe(90);
    expect(res.best?.orientH).toBe(200);
    expect(res.best?.doorWidthMargin).toBe(5);
    expect(res.best?.doorHeightMargin).toBe(10);
    expect(res.best?.liftWidthMargin).toBe(55);
    expect(res.best?.liftDepthMargin).toBe(60);
    expect(res.best?.liftHeightMargin).toBe(30);
    expect(res.best?.minMargin).toBe(5);
    expect(res.homeDoorChecked).toBe(false);
    expect(res.warningText).toBe('量度誤差及包裝都可能令傢俬無法進入');
  });

  it('2. 雪櫃70×70×180、內籠110×120×220、𨋢門80×210 → 輕鬆入到，最窄餘裕10cm', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 70,
      furnitureWidthCm: 70,
      furnitureHeightCm: 180,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 110,
      liftDepthCm: 120,
      liftHeightCm: 220,
      doorWidthCm: 80,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('easy');
    expect(res.best?.minMargin).toBe(10);
  });

  it('3. 床褥190×150×25、內籠110×120×220、𨋢門80×210 → 入唔到，只卡內籠深度差30cm，唔寫卡𨋢門闊度', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 190,
      furnitureWidthCm: 150,
      furnitureHeightCm: 25,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 110,
      liftDepthCm: 120,
      liftHeightCm: 220,
      doorWidthCm: 80,
      doorHeightCm: 210,
    });
    expect(res.status).toBe('fail');
    expect(res.best?.orientW).toBe(25);
    expect(res.best?.orientD).toBe(150);
    expect(res.best?.orientH).toBe(190);
    expect(res.best?.doorWidthMargin).toBe(55);
    expect(res.best?.doorHeightMargin).toBe(20);
    expect(res.best?.liftWidthMargin).toBe(85);
    expect(res.best?.liftDepthMargin).toBe(-30);
    expect(res.best?.liftHeightMargin).toBe(30);
    expect(res.allFailureLabels).toEqual(['內籠深度(差30cm)']);
    expect(res.shareText).not.toContain('𨋢門闊度');
  });

  it('4. 梳化200×90×85、內籠140×150×230、𨋢門90×210、大門85×205 → 僅僅入到，最窄餘裕0cm', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 90,
      doorHeightCm: 210,
      homeDoorWidthCm: 85,
      homeDoorHeightCm: 205,
    });
    expect(res.status).toBe('tight');
    expect(res.homeDoorChecked).toBe(true);
    expect(res.homeDoorNote).toBe('已連同大門尺寸一併檢查');
    expect(res.best?.minMargin).toBe(0);
    expect(res.best?.homeDoorWidthMargin).toBe(0);
    expect(res.best?.homeDoorHeightMargin).toBe(5);
  });

  it('5. 包裝測試：傢俬200×90×85，每邊加2cm → 204×94×89cm', () => {
    const res = checkFurnitureLift({
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: true,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 90,
      doorHeightCm: 210,
    });
    expect(res.effectiveFurnitureCm).toEqual({ length: 204, width: 94, height: 89 });
    expect(res.shareText).toContain('204×94×89cm');
    expect(res.shareText).toContain('連包裝(每邊加2cm)');
  });

  it('6. 單位測試：cm與吋來回3次無漂移，吋模式顯示至小數後1位', () => {
    let val = 200;
    for (let i = 0; i < 3; i++) {
      val = inchToCm(cmToInch(val));
    }
    expect(Math.abs(val - 200)).toBeLessThan(1e-9);
    expect(formatLength(5, 'in')).toBe('2.0吋');
    expect(formatSignedMargin(-30, 'in')).toBe('-11.8吋');

    const resIn = checkFurnitureLift(
      {
        furnitureLengthCm: 200,
        furnitureWidthCm: 90,
        furnitureHeightCm: 85,
        includePackaging: false,
        packagingMarginCm: 2,
        liftWidthCm: 140,
        liftDepthCm: 150,
        liftHeightCm: 230,
        doorWidthCm: 90,
        doorHeightCm: 210,
      },
      'in'
    );
    expect(resIn.shareText).toContain('吋');
    expect(resIn.shareText).not.toContain('cm');
  });

  it('7. 異常輸入：空值、0、負數、999999999均有清楚提示且無NaN及空複製文字', () => {
    const base = {
      furnitureLengthCm: 200,
      furnitureWidthCm: 90,
      furnitureHeightCm: 85,
      includePackaging: false,
      packagingMarginCm: 2,
      liftWidthCm: 140,
      liftDepthCm: 150,
      liftHeightCm: 230,
      doorWidthCm: 90,
      doorHeightCm: 210,
    };
    const emptyRes = checkFurnitureLift({ ...base, liftWidthCm: null });
    expect(emptyRes.status).toBe('empty');
    expect(emptyRes.shareText).toBe('');

    for (const bad of [0, -10, 999999999, NaN]) {
      const r = checkFurnitureLift({ ...base, furnitureLengthCm: bad });
      expect(r.status).toBe('invalid');
      expect(r.errorMessage).toBeTruthy();
      expect(r.shareText).toBe('');
      expect(r.errorMessage).not.toContain('NaN');
    }
  });
});
