import { describe, it, expect } from 'vitest';
import { calcDrinkSugar } from './calc-drink-sugar';

describe('calcDrinkSugar', () => {
  it('不同容量比例換算總糖分、方糖粒數及咖啡因', () => {
    const res = calcDrinkSugar({
      volumeMl: 500,
      sugarPer100Ml: 10,
      caffeinePer100Ml: 18,
    });
    expect(res.valid).toBe(true);
    expect(res.totalSugarG).toBe(50);
    expect(res.sugarCubes).toBe(12.5);
    expect(res.totalCaffeineMg).toBe(90);

    const cola = calcDrinkSugar({
      volumeMl: 330,
      sugarPer100Ml: 10.6,
      caffeinePer100Ml: 10,
    });
    expect(cola.totalSugarG).toBe(35);
    expect(cola.sugarCubes).toBe(8.7);
    expect(cola.totalCaffeineMg).toBe(33);
  });

  it('0或負數防錯', () => {
    expect(
      calcDrinkSugar({ volumeMl: 0, sugarPer100Ml: 10, caffeinePer100Ml: 10 }).valid
    ).toBe(false);
    const neg = calcDrinkSugar({ volumeMl: 300, sugarPer100Ml: -5, caffeinePer100Ml: -10 });
    expect(neg.valid).toBe(true);
    expect(neg.totalSugarG).toBe(0);
    expect(neg.totalCaffeineMg).toBe(0);
  });
});
