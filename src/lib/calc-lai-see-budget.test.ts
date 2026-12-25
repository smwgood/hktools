import { describe, it, expect } from 'vitest';
import {
  calculateLaiSeeBudget,
  createDefaultGroups,
  splitPacketAmount,
  buildLaiSeeCopyText,
} from './calc-lai-see-budget';

describe('calcLaiSeeBudget', () => {
  it('1. 預設例子：總封數 18、總預算 $2,100，鈔票為 $500×2、$100×6、$50×10', () => {
    const res = calculateLaiSeeBudget({ groups: createDefaultGroups() });
    expect(res.status).toBe('ok');
    expect(res.totalPackets).toBe(18);
    expect(res.totalBudget).toBe(2100);
    expect(res.notes.needed).toEqual({
      1000: 0,
      500: 2,
      100: 6,
      50: 10,
      20: 0,
      10: 0,
    });
    expect(res.notes.coinRemainderTotal).toBe(0);
  });

  it('2. 雙封計算：2人 × 每封 $500 × 雙封 ＝ 4封、$2,000', () => {
    const res = calculateLaiSeeBudget({
      groups: [
        { id: 'p', name: '父母', people: 2, amount: 500, packetsPerPerson: 2 },
      ],
    });
    expect(res.status).toBe('ok');
    expect(res.totalPackets).toBe(4);
    expect(res.totalBudget).toBe(2000);
    expect(res.notes.needed[500]).toBe(4);
  });

  it('3. 後備封計入總封數、總預算及鈔票清單', () => {
    const res = calculateLaiSeeBudget({
      groups: createDefaultGroups(),
      reserveCount: 5,
      reserveAmount: 20,
    });
    expect(res.status).toBe('ok');
    expect(res.totalPackets).toBe(23);
    expect(res.totalBudget).toBe(2200);
    expect(res.notes.needed[20]).toBe(5);
  });

  it('4. 已有新鈔扣減：需要 $100×6、已有 $100×2 → 仲要換 $100×4；多過需要顯示 0 張', () => {
    const res = calculateLaiSeeBudget({
      groups: createDefaultGroups(),
      existingNotes: { 100: 2, 500: 5 },
    });
    expect(res.notes.needed[100]).toBe(6);
    expect(res.notes.toExchange[100]).toBe(4);
    expect(res.notes.needed[500]).toBe(2);
    expect(res.notes.toExchange[500]).toBe(0);
  });

  it('5. 總預算上限與超支計算', () => {
    const under = calculateLaiSeeBudget({
      groups: createDefaultGroups(),
      budgetCap: 2500,
    });
    expect(under.budgetRemaining).toBe(400);

    const over = calculateLaiSeeBudget({
      groups: createDefaultGroups(),
      budgetCap: 2000,
    });
    expect(over.budgetRemaining).toBe(-100);
  });

  it('6. $88 拆分：$50×1、$20×1、$10×1，另需 $8 硬幣/細面額；$200 拆 $100×2', () => {
    const s88 = splitPacketAmount(88);
    expect(s88.notes).toEqual({ 1000: 0, 500: 0, 100: 0, 50: 1, 20: 1, 10: 1 });
    expect(s88.remainder).toBe(8);

    const s200 = splitPacketAmount(200);
    expect(s200.notes).toEqual({ 1000: 0, 500: 0, 100: 2, 50: 0, 20: 0, 10: 0 });
    expect(s200.remainder).toBe(0);

    const res = calculateLaiSeeBudget({
      groups: [{ id: 'a', name: '特別', people: 2, amount: 88, packetsPerPerson: 1 }],
    });
    expect(res.notes.needed[50]).toBe(2);
    expect(res.notes.needed[20]).toBe(2);
    expect(res.notes.needed[10]).toBe(2);
    expect(res.notes.coinRemainderTotal).toBe(16);
  });

  it('7. 無效輸入就地指出邊欄錯；$40/$400 僅低調提示唔阻止計算', () => {
    const bad = calculateLaiSeeBudget({
      groups: [
        { id: 'a', name: '組A', people: -1, amount: 50.5, packetsPerPerson: 1 },
      ],
      reserveCount: 2,
      reserveAmount: 0,
      existingNotes: { 100: -3 },
      budgetCap: 0,
    });
    expect(bad.status).toBe('invalid');
    expect(bad.groups[0].errors.people).toBeTruthy();
    expect(bad.groups[0].errors.amount).toBeTruthy();
    expect(bad.reserveErrors.reserveAmount).toBeTruthy();
    expect(bad.existingErrors[100]).toBeTruthy();
    expect(bad.budgetCapError).toBeTruthy();
    expect(buildLaiSeeCopyText(bad)).toBe('');

    const four = calculateLaiSeeBudget({
      groups: [{ id: 'f', name: '測試', people: 1, amount: 40, packetsPerPerson: 1 }],
    });
    expect(four.status).toBe('ok');
    expect(four.fourHintAmounts).toEqual([40]);
  });

  it('8. 全部組別人數都係 0 時回傳 empty 狀態', () => {
    const res = calculateLaiSeeBudget({
      groups: createDefaultGroups().map((g) => ({ ...g, people: 0 })),
    });
    expect(res.status).toBe('empty');
    expect(res.totalPackets).toBe(0);
    expect(res.totalBudget).toBe(0);
    expect(buildLaiSeeCopyText(res)).toBe('');
  });
});
