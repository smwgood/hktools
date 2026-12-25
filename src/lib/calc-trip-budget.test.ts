import { describe, it, expect } from 'vitest';
import {
  calcTripBudget,
  buildTripBudgetSummary,
  buildTripBudgetShareText,
} from './calc-trip-budget';

describe('calcTripBudget', () => {
  it('正常計算可動用總額、每日預算、外幣換算與剩餘金額', () => {
    const res = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      hkdToForeignRate: 19,
      expenses: [
        { id: '1', title: '拉麵', amount: 120 },
        { id: '2', title: '交通卡', amount: 380 },
      ],
    });

    expect(res.valid).toBe(true);
    expect(res.availableTotal).toBe(5000);
    expect(res.dailyBudget).toBe(1000);
    expect(res.spentTotal).toBe(500);
    expect(res.remainingTotal).toBe(4500);
    expect(res.dailyBudgetForeign).toBe(19000);
    expect(res.remainingForeign).toBe(85500);
    expect(res.isFixedOverBudget).toBe(false);
    expect(res.isOverSpent).toBe(false);
  });

  it('固定開支大於總預算時清晰標示', () => {
    const res = calcTripBudget({
      totalBudget: 4000,
      fixedCost: 5500,
      days: 4,
      hkdToForeignRate: 0,
      expenses: [],
    });
    expect(res.valid).toBe(true);
    expect(res.isFixedOverBudget).toBe(true);
    expect(res.availableTotal).toBe(-1500);
    expect(res.dailyBudget).toBe(-375);
  });

  it('日數為 0 或負數防除零錯誤', () => {
    const zero = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 2000,
      days: 0,
      hkdToForeignRate: 19,
      expenses: [],
    });
    expect(zero.valid).toBe(false);
    expect(zero.error).toContain('大於 0');
    expect(Number.isFinite(zero.dailyBudget)).toBe(true);

    const neg = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 2000,
      days: -3,
      hkdToForeignRate: 19,
      expenses: [],
    });
    expect(neg.valid).toBe(false);
  });

  it('乾淨複製與分享文字：千分位金額正確、只出現一次UTM連結、無效輸入回傳空字串', () => {
    const input = {
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      hkdToForeignRate: 19,
      expenses: [
        { id: '1', title: '拉麵', amount: 120 },
        { id: '2', title: '交通卡', amount: 380 },
      ],
    };
    const res = calcTripBudget(input);
    const copy = buildTripBudgetSummary(input, res);
    expect(copy).toContain('✈️ 外遊預算(5日)');
    expect(copy).toContain('總預算：HK$10,000');
    expect(copy).toContain('固定開支：HK$5,000');
    expect(copy).toContain('可動用總額：HK$5,000');
    expect(copy).toContain('每日平均：HK$1,000');
    expect(copy).toContain('已紀錄使費：HK$500');
    expect(copy).toContain('剩餘預算：HK$4,500');
    expect(copy).toContain('每日外幣：約 19,000 外幣');
    expect(copy).not.toContain('852kit');
    expect(copy).not.toContain('http');

    const share = buildTripBudgetShareText(input, res);
    expect(share).toContain('✈️ 外遊預算(5日)');
    expect(share).toContain('你都計吓：');
    const url = 'https://www.852kit.com/tools/trip-budget/?utm_source=share&utm_medium=referral&utm_campaign=trip-budget';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    const parsedUrl = new URL(url);
    expect([...parsedUrl.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);

    // 無效輸入或負數防錯，避免 NaN / Infinity
    const badInput = { totalBudget: NaN, fixedCost: 0, days: 0, hkdToForeignRate: 0, expenses: [] };
    const badRes = calcTripBudget(badInput);
    expect(buildTripBudgetSummary(badInput, badRes)).toBe('');
    expect(buildTripBudgetShareText(badInput, badRes)).toBe('');

    const negBudget = { totalBudget: -100, fixedCost: 0, days: 3, hkdToForeignRate: 0, expenses: [] };
    const negRes = calcTripBudget(negBudget);
    expect(buildTripBudgetSummary(negBudget, negRes)).toBe('');
    expect(buildTripBudgetShareText(negBudget, negRes)).toBe('');
  });
});
