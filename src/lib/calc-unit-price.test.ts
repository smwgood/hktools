import { describe, it, expect } from 'vitest';
import {
  compareUnitPrices,
  compareProducts,
  evaluateProduct,
  buildUnitPriceCopyText,
  buildUnitPriceShareText,
} from './calc-unit-price';
import { formatHkdAmount } from './currency';

describe('calcUnitPrice v2', () => {
  it('1. 預設 A $15/750ml、B $21.6/1.2L，B 比 A 平 10%，每 100ml 平 $0.2，無 .00', () => {
    const res = compareProducts([
      { id: 'A', price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { id: 'B', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' },
    ]);

    expect(res.status).toBe('ok');
    expect(res.headline).toBe('B比A平10%');
    expect(res.subline).toBe('每100ml平$0.2');
    expect(formatHkdAmount(res.items[0].unitPrice)).toBe('$2');
    expect(formatHkdAmount(res.items[1].unitPrice)).toBe('$1.8');
    expect(formatHkdAmount(res.bestVsSecond!.diffAmount)).toBe('$0.2');
    expect(res.items[0].unitPrice).toBe(2);
    expect(res.items[1].unitPrice).toBe(1.8);
  });

  it('2. g/kg、ml/L、件換算正確；g 對 ml 及件對卷阻止比較', () => {
    const gVsMl = compareUnitPrices(
      { price: 20, quantity: 500, unit: 'g', promo: 'regular' },
      { price: 20, quantity: 500, unit: 'ml', promo: 'regular' }
    );
    expect(gVsMl.status).toBe('incompatible');

    const pcsVsRoll = compareProducts([
      { id: 'A', price: 30, quantity: 10, unit: 'pcs', promo: 'regular' },
      { id: 'B', price: 30, quantity: 10, unit: 'roll', promo: 'regular' },
    ]);
    expect(pcsVsRoll.status).toBe('incompatible');
    expect(pcsVsRoll.hasRollWarning).toBe(true);

    const gVsKg = compareUnitPrices(
      { price: 10, quantity: 500, unit: 'g', promo: 'regular' },
      { price: 20, quantity: 1, unit: 'kg', promo: 'regular' }
    );
    expect(gVsKg.status).toBe('tie');
  });

  it('3. 買一送一、買二送一、第二件半價實付、總量、單位價正確', () => {
    const buy2get1 = evaluateProduct({
      price: 30,
      quantity: 500,
      unit: 'g',
      promo: 'buy2get1',
    });
    expect(buy2get1.packCount).toBe(3);
    expect(buy2get1.totalCost).toBe(60);
    expect(buy2get1.baseQuantity).toBe(1500);
    expect(buy2get1.unitPrice).toBe(4);

    const secondHalf = evaluateProduct({
      price: 30,
      quantity: 500,
      unit: 'g',
      promo: 'secondHalf',
    });
    expect(secondHalf.packCount).toBe(2);
    expect(secondHalf.totalCost).toBe(45);
    expect(secondHalf.baseQuantity).toBe(1000);
    expect(secondHalf.unitPrice).toBe(4.5);

    const b1g1 = evaluateProduct({
      price: 20,
      quantity: 10,
      unit: 'pcs',
      promo: 'buy1get1',
    });
    expect(b1g1.packCount).toBe(2);
    expect(b1g1.totalCost).toBe(20);
    expect(b1g1.baseQuantity).toBe(20);
    expect(b1g1.unitPrice).toBe(1);
    expect(b1g1.unitLabel).toBe('/ 件');
  });

  it('4. 多件價 2 件共 $25、任選 3 件共 $40 計算正確', () => {
    const twoFor25 = evaluateProduct({
      price: 25,
      quantity: 500,
      unit: 'ml',
      promo: 'multiBuy',
      multiCount: 2,
    });
    expect(twoFor25.valid).toBe(true);
    expect(twoFor25.packCount).toBe(2);
    expect(twoFor25.totalCost).toBe(25);
    expect(twoFor25.baseQuantity).toBe(1000);
    expect(twoFor25.unitPrice).toBe(2.5);

    const threeFor40 = evaluateProduct({
      price: 40,
      quantity: 200,
      unit: 'g',
      promo: 'multiBuy',
      multiCount: 3,
    });
    expect(threeFor40.valid).toBe(true);
    expect(threeFor40.packCount).toBe(3);
    expect(threeFor40.totalCost).toBe(40);
    expect(threeFor40.baseQuantity).toBe(600);
    expect(threeFor40.unitPrice).toBe(6.67);

    const badCount = evaluateProduct({
      price: 25,
      quantity: 500,
      unit: 'ml',
      promo: 'multiBuy',
      multiCount: 1.5,
    });
    expect(badCount.valid).toBe(false);
    expect(badCount.errors.multiCount).toBe('件數要係正整數');
  });

  it('5. 自訂實付總價/總量計算正確', () => {
    const custom = evaluateProduct({
      price: 88,
      quantity: 2,
      unit: 'L',
      promo: 'customTotal',
    });
    expect(custom.valid).toBe(true);
    expect(custom.totalCost).toBe(88);
    expect(custom.baseQuantity).toBe(2000);
    expect(custom.unitPrice).toBe(4.4);
  });

  it('6. 包裝乘數 6×330ml、4×80g 總量正確', () => {
    const cans = evaluateProduct({
      price: 39.6,
      quantity: 330,
      packMultiplier: 6,
      unit: 'ml',
      promo: 'regular',
    });
    expect(cans.baseQuantity).toBe(1980);
    expect(cans.unitPrice).toBe(2);

    const snacks = evaluateProduct({
      price: 16,
      quantity: 80,
      packMultiplier: 4,
      unit: 'g',
      promo: 'regular',
    });
    expect(snacks.baseQuantity).toBe(320);
    expect(snacks.unitPrice).toBe(5);
  });

  it('7. 第三款排名正確，移除第三款唔影響 A/B', () => {
    const threeRes = compareProducts([
      { id: 'A', name: '牌子A', price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { id: 'B', name: '牌子B', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' },
      { id: 'C', name: '牌子C', price: 25, quantity: 1, unit: 'L', promo: 'regular' },
    ]);
    expect(threeRes.ranked.map((r) => `${r.rank}.${r.evaluation.label}`)).toEqual([
      '1.牌子B',
      '2.牌子A',
      '3.牌子C',
    ]);
    expect(threeRes.headline).toBe('牌子B最平');

    const twoRes = compareProducts([
      { id: 'A', name: '牌子A', price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { id: 'B', name: '牌子B', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' },
    ]);
    expect(twoRes.headline).toBe('牌子B比牌子A平10%');
  });

  it('8. 接近同價唔會出現「抵0.1%」但「平$0」矛盾；同價寫「兩款同價」', () => {
    // A: $20 / 1000ml = 2.000c/100ml; B: $20.02 / 1000ml = 2.002c/100ml (diff = 0.002c/100ml = $0.02/L)
    const nearRes = compareProducts([
      { id: 'A', price: 20, quantity: 1, unit: 'L', promo: 'regular' },
      { id: 'B', price: 20.02, quantity: 1, unit: 'L', promo: 'regular' },
    ]);
    expect(nearRes.subline).not.toMatch(/平\$0(?:\.00?)?(?:$|\s)/);
    expect(nearRes.bestVsSecond?.kind === 'scaled' || nearRes.bestVsSecond?.kind === 'near-tie').toBe(true);
    if (nearRes.bestVsSecond?.kind === 'scaled') {
      expect(nearRes.subline).toBe('每1L平$0.02');
    }

    const tinyRes = compareProducts([
      { id: 'A', price: 100, quantity: 1000, unit: 'ml', promo: 'regular' },
      { id: 'B', price: 100.01, quantity: 1000, unit: 'ml', promo: 'regular' },
    ]);
    expect(tinyRes.subline).not.toMatch(/平\$0(?:\.00?)?(?:$|\s)/);
    expect(tinyRes.status === 'near-tie' || tinyRes.bestVsSecond?.kind === 'scaled').toBe(true);

    const exactTie = compareProducts([
      { id: 'A', price: 10, quantity: 500, unit: 'g', promo: 'regular' },
      { id: 'B', price: 20, quantity: 1, unit: 'kg', promo: 'regular' },
    ]);
    expect(exactTie.status).toBe('tie');
    expect(exactTie.headline).toBe('兩款同價');
  });

  it('9. 無效售價/數量指出邊欄錯，無勝方結果', () => {
    const res = compareProducts([
      { id: 'A', price: 0, quantity: 500, unit: 'g', promo: 'regular' },
      { id: 'B', price: 20, quantity: Number.NaN, unit: 'g', promo: 'regular' },
    ]);
    expect(res.status).toBe('incomplete');
    expect(res.cheapestId).toBeNull();
    expect(res.items[0].errors.price).toBe('售價要大過$0');
    expect(res.items[1].errors.quantity).toBe('數量要大過0');
    expect(buildUnitPriceCopyText(res)).toBe('');
  });

  it('10. 複製文字乾淨無連結；分享文字有 UTM 連結且 URL 無名稱、價格、結果', () => {
    const res = compareProducts([
      { id: 'A', name: '無糖茶細支', price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { id: 'B', name: '無糖茶大支', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' },
    ]);

    const copyText = buildUnitPriceCopyText(res);
    expect(copyText).toContain('無糖茶細支');
    expect(copyText).toContain('無糖茶大支');
    expect(copyText).toContain('無糖茶大支比無糖茶細支平10%');
    expect(copyText).not.toContain('http');

    const shareText = buildUnitPriceShareText(res);
    expect(shareText).toContain('https://www.852kit.com/tools/unit-price/?utm_source=share&utm_medium=referral&utm_campaign=unit-price');
    const urlMatch = shareText.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    const parsedUrl = new URL(urlMatch![0]);
    expect(parsedUrl.search).toBe('?utm_source=share&utm_medium=referral&utm_campaign=unit-price');
    expect(urlMatch![0]).not.toContain('無糖茶');
    expect(urlMatch![0]).not.toContain('21.6');
  });

  it('11. 實際用量 50% 時有效單位價加倍並提示變貴；預設 100% 唔影響簡單版', () => {
    const res = compareProducts([
      { id: 'A', price: 15, quantity: 750, unit: 'ml', promo: 'regular', usablePercent: 100 },
      { id: 'B', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular', usablePercent: 50 },
    ]);
    expect(res.hasUsableWasteAdjustment).toBe(true);
    expect(res.items[1].effectiveUnitPrice).toBe(3.6);
    expect(res.cheapestId).toBe('A');
    expect(res.headline).toContain('A比B平');
    expect(res.wasteWarning).toContain('50%');

    const defaultRes = compareProducts([
      { id: 'A', price: 15, quantity: 750, unit: 'ml', promo: 'regular' },
      { id: 'B', price: 21.6, quantity: 1.2, unit: 'L', promo: 'regular' },
    ]);
    expect(defaultRes.hasUsableWasteAdjustment).toBe(false);
    expect(defaultRes.wasteWarning).toBeUndefined();
  });
});
