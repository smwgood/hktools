import { describe, it, expect } from 'vitest';
import {
  HK_FOODS,
  MAX_COMPARE_SLOTS,
  getFoodById,
  filterFoods,
  filterFoodsWithFallback,
  sanitizeSavedFoodItems,
  scaleFoodRange,
  compareManyFoods,
  formatRange,
  sumMealCombo,
  buildMultiCalorieCopyText,
  buildMultiCalorieShareText,
} from './calc-hk-food-calories';

describe('calcHkFoodCalories v2', () => {
  it('1. 數字同 kcal 之間必須有一個空格', () => {
    expect(formatRange(380, 460)).toBe('約 380–460 kcal');
    expect(formatRange(200, 200)).toBe('約 200 kcal');

    const cmp = compareManyFoods([
      scaleFoodRange(getFoodById('pineapple-bun-butter'), 1),
      scaleFoodRange(getFoodById('egg-tart'), 1),
    ]);
    const copy = buildMultiCalorieCopyText(cmp);
    expect(copy).not.toMatch(/\dkcal/i);
    expect(copy).toContain(' kcal');

    const share = buildMultiCalorieShareText(cmp);
    expect(share).not.toMatch(/\dkcal/i);
    expect(share).toContain(' kcal');
  });

  it('2. 每個分類入面按最大值由高至低排序', () => {
    for (const cat of ['all', 'basic', 'hk', 'snack', 'drink-dessert'] as const) {
      const list = filterFoods('', cat);
      for (let i = 1; i < list.length; i++) {
        expect(list[i - 1].maxKcal).toBeGreaterThanOrEqual(list[i].maxKcal);
      }
    }
  });

  it('3. 支援最多 5 款食物對照並以最高 vs 最低作結論', () => {
    expect(MAX_COMPARE_SLOTS).toBe(5);
    const items = [
      scaleFoodRange(getFoodById('egg-tart'), 1),
      scaleFoodRange(getFoodById('dry-fried-beef-horfun'), 1),
      scaleFoodRange(getFoodById('pineapple-bun-butter'), 1),
      scaleFoodRange(getFoodById('white-rice'), 1),
      scaleFoodRange(getFoodById('vegetables'), 1),
    ];
    const cmp = compareManyFoods(items);
    expect(cmp.ranked.length).toBe(5);
    expect(cmp.ranked[0].item.name).toBe('乾炒牛河');
    expect(cmp.ranked[0].isHighest).toBe(true);
    expect(cmp.ranked[4].item.name).toBe('蔬菜');
    expect(cmp.ranked[4].isLowest).toBe(true);
    expect(cmp.headline).toBe('乾炒牛河最高');
    expect(cmp.subline).toContain('比蔬菜高約');
  });

  it('4. 已刪除車仔麵及兩餸飯，搜尋唔到；舊組合含已刪除食物安全略過', () => {
    expect(HK_FOODS.length).toBe(89);
    expect(HK_FOODS.some((f) => f.name.includes('車仔麵'))).toBe(false);
    expect(HK_FOODS.some((f) => f.name.includes('兩餸飯'))).toBe(false);
    expect(filterFoods('車仔麵', 'all')).toHaveLength(0);
    expect(filterFoods('兩餸飯', 'all')).toHaveLength(0);

    const restored = sanitizeSavedFoodItems([
      { id: 'two-dish-rice' },
      { id: 'cart-noodle' },
      { id: 'egg-tart' },
    ]);
    expect(restored.length).toBe(1);
    expect(restored[0].name).toBe('蛋撻');
  });

  it('5. 搜尋無結果時自動跨分類 fallback', () => {
    const res = filterFoodsWithFallback('叉燒飯', 'snack');
    expect(res.usedFallbackAll).toBe(true);
    expect(res.items.some((f) => f.name === '叉燒飯')).toBe(true);
  });

  it('6. 複製與分享格式：包全部食物同排位、自訂名稱唔入分享 URL', () => {
    const cmp = compareManyFoods([
      scaleFoodRange({ name: '私人秘密餐', serving: '一份', minKcal: 400, maxKcal: 450, isCustom: true }, 1),
      scaleFoodRange(getFoodById('egg-tart'), 1),
    ]);
    const copy = buildMultiCalorieCopyText(cmp);
    expect(copy).toContain('私人秘密餐');
    expect(copy).not.toContain('http');

    const share = buildMultiCalorieShareText(cmp);
    expect(share).not.toContain('私人秘密餐');
    expect(share).toContain(
      'https://www.852kit.com/tools/hk-food-calories/?utm_source=share&utm_medium=referral&utm_campaign=hk-food-calories'
    );
  });

  it('7. 一餐組合總和正確', () => {
    const total = sumMealCombo([
      scaleFoodRange(getFoodById('white-rice'), 1),
      scaleFoodRange(getFoodById('egg-tart'), 1),
    ]);
    expect(total.minKcal).toBe(450);
    expect(total.maxKcal).toBe(540);
  });
});
