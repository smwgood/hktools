import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  calcTripBudget,
  convertForeignExpenseToHkd,
  buildTripBudgetSummary,
  buildTripBudgetShareText,
} from './calc-trip-budget';

describe('calcTripBudget', () => {
  it('空白總預算預設唔會輸出每日金額當建議', () => {
    const res = calcTripBudget({
      totalBudget: NaN,
      fixedCost: 0,
      days: 5,
      hkdToForeignRate: 0,
      expenses: [],
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain('總預算');
  });

  it('正常計算全團與每人每日預算、外幣換算及剩餘日數重算', () => {
    const groupRes = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      remainingDays: 2,
      people: 2,
      scope: 'group',
      hkdToForeignRate: 19,
      expenses: [
        { id: '1', title: '拉麵', amount: 120 },
        { id: '2', title: '交通卡', amount: 380 },
      ],
    });
    expect(groupRes.valid).toBe(true);
    expect(groupRes.availableTotal).toBe(5000);
    expect(groupRes.dailyBudget).toBe(1000);
    expect(groupRes.spentTotal).toBe(500);
    expect(groupRes.remainingTotal).toBe(4500);
    expect(groupRes.remainingDailyBudget).toBe(2250); // 4500 / 2
    expect(groupRes.isFixedOverBudget).toBe(false);
    expect(groupRes.isOverSpent).toBe(false);

    const perPerson = calcTripBudget({
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      remainingDays: 2,
      people: 2,
      scope: 'per-person',
      hkdToForeignRate: 19,
      expenses: [{ id: '1', title: '拉麵', amount: 500 }],
    });
    expect(perPerson.dailyBudget).toBe(500);
    expect(perPerson.remainingDailyBudget).toBe(1125);
  });

  it('外幣洗費換算(含自填海外簽賬費率)', () => {
    expect(convertForeignExpenseToHkd(1900, 19, 0)).toBe(100);
    expect(convertForeignExpenseToHkd(1900, 19, 2)).toBe(102);
    expect(convertForeignExpenseToHkd(1900, 0, 0)).toBeNull();
  });

  it('固定開支大於總預算及超支即時標示', () => {
    const fixedOver = calcTripBudget({
      totalBudget: 4000,
      fixedCost: 5500,
      days: 4,
      hkdToForeignRate: 0,
      expenses: [],
    });
    expect(fixedOver.valid).toBe(true);
    expect(fixedOver.isFixedOverBudget).toBe(true);
    expect(fixedOver.availableTotal).toBe(-1500);

    const spentOver = calcTripBudget({
      totalBudget: 5000,
      fixedCost: 4000,
      days: 5,
      hkdToForeignRate: 0,
      expenses: [{ id: '1', title: '大餐', amount: 1500 }],
    });
    expect(spentOver.isOverSpent).toBe(true);
    expect(spentOver.remainingTotal).toBe(-500);
  });

  it('乾淨複製與分享文字：用「洗費」、含免責、只出現一次UTM連結', () => {
    const input = {
      totalBudget: 10000,
      fixedCost: 5000,
      days: 5,
      people: 2,
      scope: 'per-person' as const,
      hkdToForeignRate: 19,
      currencyCode: 'JPY',
      expenses: [{ id: '1', title: '拉麵', amount: 500 }],
    };
    const res = calcTripBudget(input);
    const copy = buildTripBudgetSummary(input, res);
    expect(copy).toContain('已紀錄洗費：$500');
    expect(copy).toContain('按你輸入計，非即時報價');
    expect(copy).toContain('每人(2人攤分)');
    expect(copy).not.toContain('使費');

    const share = buildTripBudgetShareText(input, res);
    expect(share).toContain('https://www.852kit.com/tools/trip-budget/?utm_source=share&utm_medium=referral&utm_campaign=trip-budget');
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/trip-budget.astro'), 'utf8');
    expect(page).toContain('world-clock');
    expect(page).toContain('baggage-check');
    expect(page).toContain('room-split-calc');
    expect(page).toContain('fx-calc');
    expect(page).not.toContain('使費');
  });
});
