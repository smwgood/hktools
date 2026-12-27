import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scaleRecipe, formatKitchenFraction, escapeHtml } from './calc-recipe-scaler';

const FORBIDDEN_WORDS = ['教學', '家長', '老師', '學生'];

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
      '鹽 少許 【少許／適量未換算，請試味】',
    ].join('\n'));
    expect(res.hasCupUnit).toBe(true);
  });

  it('支援中文數字（半斤、半隻、一隻雞蛋、兩湯匙）並輸出阿拉伯數字', () => {
    const input = [
      '豬腩肉 半斤',
      '半隻雞',
      '一隻雞蛋',
      '兩湯匙豉油',
    ].join('\n');

    const res = scaleRecipe(input, 2, 4);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('豬腩肉 1斤');
    expect(res.lines[1].output).toBe('1隻雞');
    expect(res.lines[2].output).toBe('2隻雞蛋');
    expect(res.lines[3].output).toBe('4湯匙豉油');
  });

  it('支援「1 湯匙半」「半湯匙」寫法', () => {
    const input = '生抽 1 湯匙半\n老抽 半湯匙';
    const res = scaleRecipe(input, 2, 1);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('生抽 3/4 湯匙');
    expect(res.lines[1].output).toBe('老抽 1/4湯匙');
  });

  it('帶分數 1 1/2 杯當一個數計算，唔會拆開乘；支援 ½ ¼ ¾ 同全形數字 ２', () => {
    const input = [
      '上湯 1 1/2 杯',
      '牛油 ½ 湯匙',
      '糖 ¼ 茶匙',
      '低筋麵粉 ２００ g',
    ].join('\n');

    const res = scaleRecipe(input, 2, 4);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('上湯 3 杯');
    expect(res.lines[1].output).toBe('牛油 1 湯匙');
    expect(res.lines[2].output).toBe('糖 1/2 茶匙');
    expect(res.lines[3].output).toBe('低筋麵粉 400 g');
  });

  it('範圍 2-3 杯、2至3杯、6-8隻正確縮放', () => {
    const input = '水 2-3 杯\n牛奶 2至3杯\n雞翼 6-8隻';
    const res = scaleRecipe(input, 2, 4);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('水 4-6 杯');
    expect(res.lines[1].output).toBe('牛奶 4至6杯');
    expect(res.lines[2].output).toBe('雞翼 12-16隻');
  });

  it('溫度、時間、長度唔縮放，逐行標示未換算；少許／適量標試味', () => {
    const input = [
      '焗爐預熱 180 度 30 分鐘',
      '慢火煮 1 小時',
      '切成長 5 厘米段',
      '鹽 少許',
      '胡椒粉 適量',
      '蔥花洗淨備用',
    ].join('\n');

    const res = scaleRecipe(input, 2, 4);
    expect(res.valid).toBe(true);
    expect(res.scaledCount).toBe(0);
    expect(res.unscaledCount).toBe(6);
    expect(res.lines[0].status).toBe('non-ingredient');
    expect(res.lines[0].output).toContain('180 度 30 分鐘');
    expect(res.lines[0].output).toContain('未換算');
    expect(res.lines[1].status).toBe('non-ingredient');
    expect(res.lines[1].output).toContain('1 小時');
    expect(res.lines[2].status).toBe('non-ingredient');
    expect(res.lines[2].output).toContain('5 厘米');
    expect(res.lines[3].status).toBe('seasoning');
    expect(res.lines[3].output).toContain('少許／適量未換算，請試味');
    expect(res.lines[4].status).toBe('seasoning');
    expect(res.lines[5].status).toBe('unrecognized');
    expect(res.lines[5].output).toContain('未換算');
  });

  it('廚房分數格式化（3/4 湯匙、約 1/3 茶匙）及整件單位取整提示（4.5 隻 → 約 5 隻）', () => {
    expect(formatKitchenFraction(0.75)).toBe('3/4');
    expect(formatKitchenFraction(0.38)).toBe('約 1/3');
    expect(formatKitchenFraction(1.5)).toBe('1 1/2');
    expect(formatKitchenFraction(2)).toBe('2');

    const res = scaleRecipe('雞蛋 3 隻\n糖 1/4 茶匙', 2, 3);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('雞蛋 4.5 隻（約 5 隻）');
    expect(res.lines[1].output).toBe('糖 約 1/3 茶匙');
  });

  it('斤兩互換提示（12 兩 → 0.75 斤、1.5 斤 → 1 斤 8 兩）', () => {
    const res = scaleRecipe('瘦肉 12 兩\n豬腩肉 1.5 斤', 2, 2);
    expect(res.valid).toBe(true);
    expect(res.lines[0].output).toBe('瘦肉 12 兩（0.75 斤）');
    expect(res.lines[1].output).toBe('豬腩肉 1.5 斤（1 斤 8 兩）');
  });

  it('兩個摺疊內容唔重複（點計出嚟逐行對照、數學步驟公式代入）且無禁用字眼', () => {
    const res = scaleRecipe('豬腩肉 半斤\n鹽 少許\n焗爐 180 度', 2, 4);
    expect(res.plain).toContain('→');
    expect(res.plain).toContain('未換算');
    expect(res.math).toContain('已知條件：');
    expect(res.math).toContain('公式：');
    expect(res.math).toContain('代入數字：');
    expect(res.plain).not.toBe(res.math);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/recipe-scaler.astro'), 'utf8');
    expect(page).toContain('複製縮放後材料');
    expect(page).not.toContain('一鍵複製縮放後食譜');
    expect(page).toContain('只貼材料清單，唔好貼步驟');
    expect(page).toContain('data-stepper="1"');
    expect(page).toContain('festival-banquet');
    expect(page).toContain('hotpot-planner');
    expect(page).toContain('weight-converter');
    expect(page).toContain('cake-size');

    // Check XSS safety: no innerHTML assignment in script
    expect(page).not.toContain('innerHTML');
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');

    const allText = [res.plain, res.math, page].join('\n');
    for (const w of FORBIDDEN_WORDS) {
      expect(allText, `forbidden word "${w}"`).not.toContain(w);
    }
  });

  it('目標份量或原本份量為 0／負數防錯並清空步驟', () => {
    const input = '麵粉 100 g';
    const zeroOrig = scaleRecipe(input, 0, 4);
    expect(zeroOrig.valid).toBe(false);
    expect(zeroOrig.outputText).toBe('');
    expect(zeroOrig.plain).toBe('—');
    expect(zeroOrig.math).toBe('—');
    expect(scaleRecipe(input, 2, 0).valid).toBe(false);
    expect(scaleRecipe(input, 2, -3).valid).toBe(false);
    expect(scaleRecipe(input, Number.NaN, 2).valid).toBe(false);
  });
});
