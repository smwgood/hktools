import { describe, expect, it } from 'vitest';
import {
  buildSlices,
  buildWheelShareText,
  calcProbabilities,
  calcTargetRotation,
  getSliceAtRotation,
  parseWheelInput,
  pickWeightedIndex,
  removeEntryAt,
  resolvePresetOnManualListEdit,
  shouldSwitchPreset,
  WHEEL_PRESETS,
} from './calc-decision-wheel';

describe('calc-decision-wheel', () => {
  it('1. 名單解析：空行、空格、重複名稱、超過100個及名稱過長', () => {
    const basic = parseWheelInput('  茶餐廳  \n\n米線\n茶餐廳\n');
    expect(basic.errors).toEqual([]);
    expect(basic.entries.map((e) => e.name)).toEqual(['茶餐廳', '米線', '茶餐廳']);
    expect(basic.canSpin).toBe(true);

    const tooMany = Array.from({ length: 101 }, (_, i) => `項目${i + 1}`).join('\n');
    const overRes = parseWheelInput(tooMany);
    expect(overRes.errors.length).toBe(1);
    expect(overRes.errors[0].lineNumber).toBe(101);
    expect(overRes.canSpin).toBe(false);

    const tooLong = parseWheelInput(`${'字'.repeat(41)}\n正常`);
    expect(tooLong.errors.length).toBe(1);
    expect(tooLong.errors[0].message).toContain('40個字');
  });

  it('2. 權重解析：名稱*3正確；0/負數/小數/非數字/錯誤格式報錯', () => {
    const ok = parseWheelInput('阿明*3\n阿強*1\n阿May');
    expect(ok.errors).toEqual([]);
    expect(ok.entries.map((e) => e.weight)).toEqual([3, 1, 1]);
    expect(ok.totalWeight).toBe(5);

    const badCases = ['甲*0', '乙*-2', '丙*1.5', '丁*abc', '*3', '戊*101', '己*'];
    for (const bad of badCases) {
      const r = parseWheelInput(`${bad}\n正常選項`);
      expect(r.errors.length, bad).toBe(1);
      expect(r.canSpin, bad).toBe(false);
    }
  });

  it('3. 機率計算：阿明*3/阿強*1/阿May*1 為60%/20%/20%，總和100.0%', () => {
    const parsed = parseWheelInput('阿明*3\n阿強*1\n阿May*1');
    const probs = calcProbabilities(parsed.entries);
    expect(probs.map((p) => p.percentLabel)).toEqual(['60.0%', '20.0%', '20.0%']);
    const sum1 = probs.reduce((s, p) => s + Math.round(p.percent * 10), 0);
    expect(sum1).toBe(1000);

    const thirds = calcProbabilities(parseWheelInput('A\nB\nC').entries);
    const sum3 = thirds.reduce((s, p) => s + Math.round(p.percent * 10), 0);
    expect(sum3).toBe(1000);
  });

  it('4. 加權抽選邊界：固定隨機值精準對應權重區間', () => {
    const entries = parseWheelInput('阿明*3\n阿強*1\n阿May*1').entries;
    expect(pickWeightedIndex(entries, 0)).toBe(0);
    expect(pickWeightedIndex(entries, 0.5999)).toBe(0);
    expect(pickWeightedIndex(entries, 0.6)).toBe(1);
    expect(pickWeightedIndex(entries, 0.7999)).toBe(1);
    expect(pickWeightedIndex(entries, 0.8)).toBe(2);
    expect(pickWeightedIndex(entries, 0.9999)).toBe(2);
  });

  it('5. 轉盤角度：總和360度，停止時指針精準指向中獎格', () => {
    const entries = parseWheelInput('阿明*3\n阿強*1\n阿May*1').entries;
    const slices = buildSlices(entries);
    const sumDeg = slices.reduce((s, sl) => s + sl.spanDeg, 0);
    expect(sumDeg).toBeCloseTo(360, 6);
    expect(slices[0].spanDeg).toBeCloseTo(216, 6);
    expect(slices[1].spanDeg).toBeCloseTo(72, 6);

    let current = 0;
    for (const targetSlice of slices) {
      current = calcTargetRotation(current, targetSlice, 0.5, 5);
      const landed = getSliceAtRotation(slices, current);
      expect(landed?.index).toBe(targetSlice.index);
    }
  });

  it('6. 少於2個選項唔可以轉', () => {
    expect(parseWheelInput('').canSpin).toBe(false);
    expect(parseWheelInput('得一個').canSpin).toBe(false);
  });

  it('7. 移除中獎者後，名單/權重/機率正確更新', () => {
    const parsed = parseWheelInput('阿明*3\n阿強*1\n阿May*1');
    const nextText = removeEntryAt(parsed.entries, 0);
    expect(nextText).toBe('阿強\n阿May');
    const reparsed = parseWheelInput(nextText);
    const probs = calcProbabilities(reparsed.entries);
    expect(probs.map((p) => p.percentLabel)).toEqual(['50.0%', '50.0%']);
  });

  it('8. 修改名單後切換預設：取消不覆寫，確認才切換', () => {
    expect(shouldSwitchPreset(false, () => false)).toBe(true);
    expect(shouldSwitchPreset(true, () => false)).toBe(false);
    expect(shouldSwitchPreset(true, () => true)).toBe(true);
  });

  it('9. XSS安全：script標籤原樣保留為文字(頁面以textContent渲染)', () => {
    const payload = '<script>alert(1)</script>';
    const parsed = parseWheelInput(`${payload}\n正常選項`);
    expect(parsed.entries[0].name).toBe(payload);
    const share = buildWheelShareText('抽獎結果', payload, 1, true);
    expect(share).toBe(`852kit 抽獎結果：第1次抽中${payload}`);
  });

  it('10. 複製文字同畫面結果一致，不包含完整參加者名單', () => {
    const raffleShare = buildWheelShareText('抽獎結果', '阿明', 1, true);
    expect(raffleShare).toBe('852kit 抽獎結果：第1次抽中阿明');
    expect(raffleShare).not.toContain('阿強');

    const foodShare = buildWheelShareText('今日食咩好？', '米線', 1, false);
    expect(foodShare).toBe('今日食咩好？轉盤結果：米線');
  });

  it('11. 重複名稱只移除抽中嗰一個名額', () => {
    const parsed = parseWheelInput('阿明\n阿強\n阿明');
    const nextText = removeEntryAt(parsed.entries, 0);
    expect(nextText).toBe('阿強\n阿明');
    expect(parseWheelInput(nextText).entries.length).toBe(2);
  });

  it('12. 手動改預設名單時自動轉為自訂名單；不覆寫用戶自訂標題', () => {
    expect(resolvePresetOnManualListEdit('food', '今日食咩好？', '今日食咩好？', false)).toEqual({
      nextPresetId: 'custom',
      nextTitle: '自訂名單',
      switchedToCustom: true,
    });
    expect(resolvePresetOnManualListEdit('food', '公司尾牙抽獎', '今日食咩好？', true)).toEqual({
      nextPresetId: 'custom',
      nextTitle: '公司尾牙抽獎',
      switchedToCustom: true,
    });
    expect(resolvePresetOnManualListEdit('raffle', '抽獎結果', '抽獎結果', false)).toEqual({
      nextPresetId: 'raffle',
      nextTitle: '抽獎結果',
      switchedToCustom: false,
    });
  });

  it('13. 食物預設準確等於指定十項與次序', () => {
    const food = WHEEL_PRESETS.find((p) => p.id === 'food');
    expect(food?.items).toEqual([
      '茶餐廳',
      '兩餸飯',
      '米線',
      '壽司',
      '漢堡',
      '薄餅',
      '韓國菜',
      '泰國菜',
      '打邊爐',
      '自己煮',
    ]);
  });
});
