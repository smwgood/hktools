import { describe, it, expect } from 'vitest';
import {
  ALL_DISH_KEYS,
  calcFestivalBanquet,
} from './calc-festival-banquet';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生'];

describe('calcFestivalBanquet', () => {
  it('by-people calculates recommended tables and effective portions with child/senior weights', () => {
    const res = calcFestivalBanquet({
      mode: 'by-people',
      scene: 'reunion',
      adults: 10,
      children: 2,
      seniors: 2,
      tables: 1,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'mid',
    });
    expect(res.valid).toBe(true);
    expect(res.totalHeadcount).toBe(14);
    expect(res.effectivePeople).toBe(12.6); // 10 + 2*0.5 + 2*0.8
    expect(res.recommendedTables).toBe(2);
    expect(res.heroValue).toBe('建議2圍');
    expect(res.dishItems.length).toBe(8);
  });

  it('by-tables calculates estimated people range cleanly', () => {
    const res = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'dongzhi',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 3,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'low',
    });
    expect(res.valid).toBe(true);
    expect(res.recommendedTables).toBe(3);
    expect(res.heroValue).toBe('約30–36人');
    expect(res.sceneLabel).toBe('冬至');
  });

  it('different scenes adjust dish count hint and portion amounts', () => {
    const reunion = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 2,
      selectedDishes: ['meat'],
      drinkRatio: 'mid',
    });
    const casual = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'casual',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 2,
      selectedDishes: ['meat'],
      drinkRatio: 'mid',
    });
    expect(reunion.dishCountHint).not.toBe(casual.dishCountHint);
    expect(reunion.dishItems[0].amountText).not.toBe(casual.dishItems[0].amountText);
  });

  it('syncs per-table note with actual calculated range and notes extra dishes in casual scene', () => {
    const casual = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'casual',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 1,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'mid',
    });
    const meat = casual.dishItems.find((i) => i.key === 'meat')!;
    expect(meat.perTableNote).toContain(meat.amountText);
    expect(casual.subline).toContain('多過六類屬自己加餸');
    expect(casual.plain).toContain('紅酒白酒啤酒汽水按口味揀一至兩類買，唔使樣樣買到上限');
  });

  it('unchecked dishes are completely omitted from shopping list', () => {
    const res = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 1,
      selectedDishes: ['chicken', 'fish'],
      drinkRatio: 'low',
    });
    expect(res.dishItems.map((i) => i.key)).toEqual(['chicken', 'fish']);
    expect(res.copyText).not.toContain('・燒味');
    expect(res.copyText).not.toContain('・甜品');
  });

  it('scales alcohol quantities by drinking ratio (low < high)', () => {
    const low = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 2,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'low',
    });
    const high = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 2,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'high',
    });
    const lowBeer = low.drinkItems.find((i) => i.key === 'beer')!.amountText;
    const highBeer = high.drinkItems.find((i) => i.key === 'beer')!.amountText;
    expect(lowBeer).not.toBe(highBeer);
  });

  it('rejects zero/negative people or tables and clears copy/share/steps', () => {
    const zeroPeople = calcFestivalBanquet({
      mode: 'by-people',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: 1,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'mid',
    });
    expect(zeroPeople.valid).toBe(false);
    expect(zeroPeople.heroValue).toBe('—');
    expect(zeroPeople.copyText).toBe('');
    expect(zeroPeople.shareText).toBe('');
    expect(zeroPeople.plain).toBe('—');

    const badTables = calcFestivalBanquet({
      mode: 'by-tables',
      scene: 'reunion',
      adults: 0,
      children: 0,
      seniors: 0,
      tables: -1,
      selectedDishes: ALL_DISH_KEYS,
      drinkRatio: 'mid',
    });
    expect(badTables.valid).toBe(false);
  });

  it('includes kg conversion reference, UTM share URL without input params, and zero forbidden words', () => {
    const res = calcFestivalBanquet({
      mode: 'by-people',
      scene: 'reunion',
      adults: 10,
      children: 0,
      seniors: 0,
      tables: 1,
      selectedDishes: ['siuMei', 'veggie'],
      drinkRatio: 'mid',
      budgetPerTable: 3000,
    });
    expect(res.copyText).toContain('千克');
    expect(res.copyText).not.toContain('公斤');
    expect(res.copyText).toContain('$3,000');
    expect(res.shareText).toContain('utm_source=share');
    expect(res.shareText).not.toContain('budget');
    expect(res.shareText).not.toContain('adults');
    const allText = [res.keyLine, res.plain, res.copyText, res.shareText].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(allText).not.toContain(w);
    }
  });
});
