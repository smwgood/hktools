import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  calcCostPerMlCompare,
  calcPaoExpiry,
  calcUsageDays,
} from './calc-skincare';

describe('calcSkincare', () => {
  it('計算PAO開封到期日(英式日期)與月底夾齊', () => {
    const r = calcPaoExpiry('2026-12-01', 12, '2026-12-28');
    expect(r.valid).toBe(true);
    expect(r.openDateUk).toBe('1/12/2026');
    expect(r.expiryDateUk).toBe('1/12/2027');
    expect(r.daysRemaining).toBe(338);
    expect(r.isExpired).toBe(false);

    // 2026-01-31 + 1 month -> 2026-02-28 (not March!)
    const feb = calcPaoExpiry('2026-01-31', 1, '2026-03-05');
    expect(feb.expiryDateUk).toBe('28/2/2026');
    expect(feb.isExpired).toBe(true);
  });

  it('計算每ml成本比較兩款產品', () => {
    const cmp = calcCostPerMlCompare(240, 30, 350, 50);
    // A = $8/ml, B = $7/ml => B cheaper by 12.5%
    expect(cmp.valid).toBe(true);
    expect(cmp.aPerMl).toBe(8);
    expect(cmp.bPerMl).toBe(7);
    expect(cmp.aPer30Ml).toBe(240);
    expect(cmp.bPer30Ml).toBe(210);
    expect(cmp.cheaper).toBe('B');
    expect(cmp.diffPercent).toBe(12.5);
  });

  it('計算每日用量可用日數同補貨日期', () => {
    const u = calcUsageDays(30, 0.5, '2026-12-01');
    expect(u.valid).toBe(true);
    expect(u.daysLast).toBe(60);
    expect(u.approxMonths).toBe(2);
    expect(u.restockDateUk).toBe('30/1/2027');

    expect(calcUsageDays(0, 1).valid).toBe(false);
    expect(calcPaoExpiry('', 12).valid).toBe(false);
    expect(calcCostPerMlCompare(0, 30, 100, 50).valid).toBe(false);
  });

  it('頁面包含停用提醒、月數加減掣與指定相關工具', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/skincare-calc.astro'), 'utf8');
    expect(page).toContain('變色');
    expect(page).toContain('data-stepper="1"');
    expect(page).toContain("relatedToolIds={['unit-price', 'discount-stack', 'womens-size', 'ring-size']}");
  });
});
