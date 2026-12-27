import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BUFFET_PRESETS, calcBuffet } from './calc-buffet';

describe('calcBuffet', () => {
  it('計算回本進度、尚差幾多同加一服務費', () => {
    const res = calcBuffet({
      pricePerPerson: 300,
      serviceChargePercent: 10,
      people: 1,
      items: [
        { id: '1', name: '刺身', qty: 3, unitValue: 50 },
        { id: '2', name: '壽司', qty: 5, unitValue: 20 },
      ],
    });
    // bill = 330, value = 150 + 100 = 250, shortfall = 80, avgCost = 330 / 8 = 41.25
    expect(res.valid).toBe(true);
    expect(res.perPersonTotal).toBe(330);
    expect(res.totalBill).toBe(330);
    expect(res.totalItems).toBe(8);
    expect(res.totalValue).toBe(250);
    expect(res.shortfall).toBe(80);
    expect(res.isBreakEven).toBe(false);
    expect(res.progressPercent).toBe(75.76);
    expect(res.avgCostPerItem).toBe(41.25);
  });

  it('已回本超額與多人總帳單計算準確', () => {
    const res = calcBuffet({
      pricePerPerson: 500,
      serviceChargePercent: 10,
      people: 2,
      items: [
        { id: '1', name: '海鮮冷盤', qty: 4, unitValue: 200 },
        { id: '2', name: '甜品', qty: 4, unitValue: 100 },
      ],
    });
    // bill = 1100, value = 1200, diff = +100
    expect(res.totalBill).toBe(1100);
    expect(res.totalValue).toBe(1200);
    expect(res.shortfall).toBe(0);
    expect(res.diff).toBe(100);
    expect(res.isBreakEven).toBe(true);
    expect(res.avgCostPerItem).toBe(137.5);
  });

  it('0或負數防錯與預設情境完整', () => {
    expect(calcBuffet({ pricePerPerson: 0, serviceChargePercent: 10, people: 1, items: [] }).valid).toBe(false);
    expect(BUFFET_PRESETS.length).toBeGreaterThanOrEqual(2);
    const noItems = calcBuffet({ pricePerPerson: 200, serviceChargePercent: 0, people: 1, items: [] });
    expect(noItems.valid).toBe(true);
    expect(noItems.shortfall).toBe(200);
    expect(noItems.avgCostPerItem).toBe(0);
  });

  it('頁面包含娛樂提醒、雙摺疊與指定相關工具', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/buffet-calc.astro'), 'utf8');
    expect(page).toContain('暴食');
    expect(page).toContain("relatedToolIds={['hk-food-calories', 'hotpot-planner', 'split-bill', 'discount-stack']}");
    expect(page).toContain('data-stepper="1"');
  });
});
