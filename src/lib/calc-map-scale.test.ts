import { describe, expect, it } from 'vitest';
import { calcRealDistance, calcScaleDenominator } from './calc-map-scale';

describe('calc-map-scale', () => {
  it('guards 0 and negative inputs', () => {
    expect(calcRealDistance(0, 10, 'cm').valid).toBe(false);
    expect(calcRealDistance(50000, -2, 'cm').valid).toBe(false);
    expect(calcScaleDenominator(0, 'cm', 1, 'km').valid).toBe(false);
    expect(calcScaleDenominator(2, 'cm', 0, 'km').valid).toBe(false);
  });

  it('converts 1:50000 map and 1:100 floorplan distances accurately', () => {
    const mapRes = calcRealDistance(50000, 4, 'cm');
    expect(mapRes.valid).toBe(true);
    expect(mapRes.realM).toBe(2000);
    expect(mapRes.realKm).toBe(2);

    const planRes = calcRealDistance(100, 35, 'mm');
    expect(planRes.realCm).toBe(350);
    expect(planRes.realM).toBe(3.5);
  });

  it('reverses scale denominator from map and real distances', () => {
    expect(calcScaleDenominator(2, 'cm', 1, 'km').ratioText).toBe('1:50000');
    expect(calcScaleDenominator(5, 'cm', 5, 'm').ratioText).toBe('1:100');
  });
});
