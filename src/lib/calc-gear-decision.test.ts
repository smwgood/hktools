import { describe, expect, it } from 'vitest';
import { decideGearList } from './calc-gear-decision';

describe('decideGearList', () => {
  it('returns core essentials even for light indoor sunny trip', () => {
    const items = decideGearList({
      weather: 'sunny',
      temp: 'cool',
      setting: 'indoor',
      overnight: false,
    });
    expect(items.some((i) => i.id === 'phone')).toBe(true);
    expect(items.some((i) => i.id === 'umbrella')).toBe(false);
    expect(items.some((i) => i.id === 'clothes')).toBe(false);
  });

  it('adds rain gear, heat gear, and outdoor items appropriately', () => {
    const items = decideGearList({
      weather: 'rain',
      temp: 'hot',
      setting: 'outdoor',
      overnight: false,
    });
    const ids = items.map((i) => i.id);
    expect(ids).toContain('umbrella');
    expect(ids).toContain('shoe-cover');
    expect(ids).toContain('water');
    expect(ids).toContain('fan');
    expect(ids).toContain('mosquito');
    expect(ids).toContain('powerbank');
  });

  it('includes overnight essentials without duplicating powerbank', () => {
    const items = decideGearList({
      weather: 'showers',
      temp: 'cold-ac',
      setting: 'mixed',
      overnight: true,
    });
    const ids = items.map((i) => i.id);
    expect(ids).toContain('fold-umbrella');
    expect(ids).toContain('cardigan');
    expect(ids).toContain('charger');
    expect(ids).toContain('clothes');
    expect(ids.filter((id) => id === 'powerbank').length).toBe(1);
  });
});
