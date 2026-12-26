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
    expect(cmp.totalRangeText).toBe('約 580–720 kcal');
    expect(cmp.totalRangeText).not.toMatch(/\dkcal/i);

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

  it('6. 複製與分享格式：包全部食物、份量、排位同一餐加埋總數；自訂名稱唔入分享 URL', () => {
    const cmp = compareManyFoods([
      scaleFoodRange({ name: '私人秘密餐', serving: '一份', minKcal: 400, maxKcal: 450, isCustom: true }, 1.5),
      scaleFoodRange(getFoodById('egg-tart'), 0.5),
    ]);
    const copy = buildMultiCalorieCopyText(cmp);
    expect(copy).toContain('私人秘密餐');
    expect(copy).toContain('一份半');
    expect(copy).toContain('半份');
    expect(copy).toContain(`一餐加埋：${cmp.totalRangeText}`);
    expect(copy).not.toContain('http');

    const share = buildMultiCalorieShareText(cmp);
    expect(share).not.toContain('私人秘密餐');
    expect(share).toContain(`一餐加埋：${cmp.totalRangeText}`);
    expect(share).toContain('一份半');
    expect(share).toContain(
      'https://www.852kit.com/tools/hk-food-calories/?utm_source=share&utm_medium=referral&utm_campaign=hk-food-calories'
    );
  });

  it('7. 兩款加埋、五款加埋、份量比例計入總數與加減即時更新', () => {
    const two = compareManyFoods([
      scaleFoodRange(getFoodById('pineapple-bun-butter'), 1),
      scaleFoodRange(getFoodById('egg-tart'), 1),
    ]);
    expect(two.totalMinKcal).toBe(580);
    expect(two.totalMaxKcal).toBe(720);
    expect(two.totalRangeText).toBe('約 580–720 kcal');

    // Half + double scaling
    const scaled = compareManyFoods([
      scaleFoodRange(getFoodById('pineapple-bun-butter'), 0.5), // 190-230
      scaleFoodRange(getFoodById('egg-tart'), 2), // 400-520
    ]);
    expect(scaled.totalMinKcal).toBe(590);
    expect(scaled.totalMaxKcal).toBe(750);

    // 5 foods combined
    const fiveItems = [
      scaleFoodRange(getFoodById('egg-tart'), 1), // 200-260
      scaleFoodRange(getFoodById('dry-fried-beef-horfun'), 1), // 850-1100
      scaleFoodRange(getFoodById('pineapple-bun-butter'), 1), // 380-460
      scaleFoodRange(getFoodById('white-rice'), 1), // 250-280
      scaleFoodRange(getFoodById('vegetables'), 1), // 30-60
    ];
    const five = compareManyFoods(fiveItems);
    expect(five.totalMinKcal).toBe(1710);
    expect(five.totalMaxKcal).toBe(2160);
    expect(five.totalRangeText).toBe('約 1710–2160 kcal');

    // Removing last item updates total immediately
    const four = compareManyFoods(fiveItems.slice(0, 4));
    expect(four.totalMinKcal).toBe(1680);
    expect(four.totalMaxKcal).toBe(2100);
    expect(four.totalRangeText).toBe('約 1680–2100 kcal');
  });

  it('8. 兩款或以上最大值相同時大標題寫明並列最高', () => {
    const tied = compareManyFoods([
      scaleFoodRange(getFoodById('siu-mei-combo-rice'), 1), // 720-920
      scaleFoodRange(getFoodById('singapore-noodle'), 1), // 700-920
      scaleFoodRange(getFoodById('egg-tart'), 1), // 200-260
    ]);
    expect(tied.ranked[0].rank).toBe(1);
    expect(tied.ranked[1].rank).toBe(1);
    expect(tied.ranked[0].isHighest).toBe(true);
    expect(tied.ranked[1].isHighest).toBe(true);
    expect(tied.ranked[2].rank).toBe(3);
    expect(tied.ranked[2].isHighest).toBe(false);
    expect(tied.headline).toContain('燒味雙拼飯');
    expect(tied.headline).toContain('星洲炒米');
    expect(tied.headline).toContain('並列最高');

    const copy = buildMultiCalorieCopyText(tied);
    expect(copy).toContain('並列最高');
    expect(copy).toContain('燒味雙拼飯(最高)');
    expect(copy).toContain('星洲炒米(最高)');
  });

  it('9. 一餐組合總和 helper 正確', () => {
    const total = sumMealCombo([
      scaleFoodRange(getFoodById('white-rice'), 1),
      scaleFoodRange(getFoodById('egg-tart'), 1),
    ]);
    expect(total.minKcal).toBe(450);
    expect(total.maxKcal).toBe(540);
  });
});
