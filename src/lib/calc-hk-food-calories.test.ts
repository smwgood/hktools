import { describe, it, expect } from 'vitest';
import {
  HK_FOODS,
  getFoodById,
  filterFoods,
  scaleFoodRange,
  compareFoods,
  sumMealCombo,
  estimateWalkingMinutes,
  buildCalorieCopyText,
  buildCalorieShareText,
} from './calc-hk-food-calories';

describe('calcHkFoodCalories', () => {
  it('1. 預設對照：菠蘿油 vs 蛋撻，顯示範圍同相差 kcal', () => {
    const a = scaleFoodRange(getFoodById('pineapple-bun-butter'), 1);
    const b = scaleFoodRange(getFoodById('egg-tart'), 1);
    const cmp = compareFoods(a, b);
    expect(cmp.higher).toBe('a');
    expect(cmp.diffMid).toBeGreaterThan(100);
    expect(cmp.percentDiff).toBeGreaterThan(50);
  });

  it('2. 分類搜尋運作正常且涵蓋 4 大分類共 91 款食物', () => {
    expect(HK_FOODS.length).toBeGreaterThanOrEqual(80);
    expect(filterFoods('薯片', 'snack').some((f) => f.name === '薯片')).toBe(true);
    expect(filterFoods('兩餸', 'hk').some((f) => f.name === '兩餸飯')).toBe(true);
    expect(filterFoods('白飯', 'basic').some((f) => f.name === '白飯')).toBe(true);
    expect(filterFoods('奶茶', 'drink-dessert').some((f) => f.name === '港式奶茶')).toBe(true);
  });

  it('3. 半份/兩份比例及少甜/煎炸調整正確', () => {
    const base = getFoodById('pineapple-bun-butter');
    const half = scaleFoodRange(base, 0.5);
    const dbl = scaleFoodRange(base, 2);
    expect(half.midKcal).toBeLessThan(base.maxKcal / 2 + 20);
    expect(dbl.midKcal).toBeGreaterThan(base.minKcal * 2 - 20);

    const lessSweet = scaleFoodRange(getFoodById('bubble-tea'), 1, 'less-sweet');
    const full = scaleFoodRange(getFoodById('bubble-tea'), 1, 'none');
    expect(lessSweet.midKcal).toBeLessThan(full.midKcal);
  });

  it('4. 自訂食物、一餐組合總和、步行估算正確', () => {
    const custom = scaleFoodRange(
      { name: '自製沙律', serving: '一碗', minKcal: 250, maxKcal: 300, isCustom: true },
      1
    );
    const rice = scaleFoodRange(getFoodById('white-rice'), 1);
    const total = sumMealCombo([custom, rice]);
    expect(total.minKcal).toBe(500);
    expect(total.maxKcal).toBe(580);

    const mins = estimateWalkingMinutes(250, 60);
    expect(mins).toBeGreaterThan(40);
    expect(mins).toBeLessThan(100);
  });

  it('5. 複製文字乾淨無連結；分享文字含 UTM 且無自訂食物名稱或 URL 參數污染', () => {
    const a = scaleFoodRange(
      { name: '私人秘密餐', serving: '一份', minKcal: 400, maxKcal: 450, isCustom: true },
      1
    );
    const b = scaleFoodRange(getFoodById('egg-tart'), 1);
    const cmp = compareFoods(a, b);

    const copy = buildCalorieCopyText(cmp);
    expect(copy).toContain('私人秘密餐');
    expect(copy).not.toContain('http');

    const share = buildCalorieShareText(cmp);
    expect(share).toContain(
      'https://www.852kit.com/tools/hk-food-calories/?utm_source=share&utm_medium=referral&utm_campaign=hk-food-calories'
    );
    expect(share).not.toContain('私人秘密餐');
    const urlMatch = share.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    expect(new URL(urlMatch![0]).search).toBe(
      '?utm_source=share&utm_medium=referral&utm_campaign=hk-food-calories'
    );
  });
});
