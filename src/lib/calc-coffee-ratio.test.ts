import { describe, it, expect } from 'vitest';
import { calcWaterFromCoffee, calcCoffeeFromWater } from './calc-coffee-ratio';

describe('calcCoffeeRatio', () => {
  it('已知粉重 15g + 粉水比 1:16 → 總水量 240g 且三段總和正確', () => {
    const res = calcWaterFromCoffee(15, 16);
    expect(res.valid).toBe(true);
    expect(res.coffeeG).toBe(15);
    expect(res.waterG).toBe(240);
    expect(res.stages).toHaveLength(3);
    const sumAdd = res.stages.reduce((acc, s) => acc + s.addWaterG, 0);
    expect(sumAdd).toBe(240);
    expect(res.stages[2].cumulativeWaterG).toBe(240);
  });

  it('已知水量 300ml 反推建議粉量（1:15 → 20g）', () => {
    const res = calcCoffeeFromWater(300, 15);
    expect(res.valid).toBe(true);
    expect(res.coffeeG).toBe(20);
    expect(res.waterG).toBe(300);
  });

  it('自訂粉水比與 0／負數防錯', () => {
    const custom = calcWaterFromCoffee(18, 17.5);
    expect(custom.waterG).toBe(315);

    expect(calcWaterFromCoffee(0, 15).valid).toBe(false);
    expect(calcWaterFromCoffee(15, -16).valid).toBe(false);
    expect(calcCoffeeFromWater(0, 16).valid).toBe(false);
    expect(calcCoffeeFromWater(240, 0).valid).toBe(false);
  });
});
