import { describe, it, expect } from 'vitest';
import { scaleRecipe } from './calc-recipe-scaler';

describe('calcRecipeScaler', () => {
  it('按比例縮放整數、小數及分數 1/2 放大兩倍變 1', () => {
    const input = [
      '低筋麵粉 200 g',
      '牛油 1.5 湯匙',
      '牛奶 1/2 杯',
      '鹽 少許',
    ].join('\n');

    const res = scaleRecipe(input, 2, 4);
    expect(res.valid).toBe(true);
    expect(res.factor).toBe(2);
    expect(res.outputText).toBe([
      '低筋麵粉 400 g',
      '牛油 3 湯匙',
      '牛奶 1 杯',
      '鹽 少許',
    ].join('\n'));
  });

  it('無數字行原樣保留，縮細份量正確保留最多 2 位小數', () => {
    const input = '雞蛋 3 隻\n胡椒粉 適量\n糖 1/4 茶匙';
    const res = scaleRecipe(input, 4, 2);
    expect(res.valid).toBe(true);
    expect(res.outputText).toBe('雞蛋 1.5 隻\n胡椒粉 適量\n糖 0.13 茶匙');
  });

  it('目標份量或原本份量為 0／負數防錯', () => {
    const input = '麵粉 100 g';
    expect(scaleRecipe(input, 0, 4).valid).toBe(false);
    expect(scaleRecipe(input, 2, 0).valid).toBe(false);
    expect(scaleRecipe(input, 2, -3).valid).toBe(false);
    expect(scaleRecipe(input, Number.NaN, 2).valid).toBe(false);
  });
});
