import { describe, it, expect } from 'vitest';
import { calcMaintenanceStatus } from './calc-home-maintenance';

describe('calcHomeMaintenance', () => {
  it('跨月／跨年計算下次到期日與剩餘日數', () => {
    const res = calcMaintenanceStatus(
      { id: '1', name: '洗冷氣隔塵網', lastDoneDate: '2026-12-15', cycleDays: 30 },
      '2026-12-24'
    );
    expect(res.valid).toBe(true);
    expect(res.nextDueDate).toBe('2027-01-14');
    expect(res.daysRemaining).toBe(21);
    expect(res.statusLabel).toBe('仲有 21 日');
    expect(res.isOverdue).toBe(false);
  });

  it('逾期項目顯示負數日數及「已逾期 X 日」', () => {
    const res = calcMaintenanceStatus(
      { id: '2', name: '換濾芯', lastDoneDate: '2026-06-01', cycleDays: 180 },
      '2026-12-24'
    );
    expect(res.valid).toBe(true);
    expect(res.nextDueDate).toBe('2026-11-28');
    expect(res.daysRemaining).toBe(-26);
    expect(res.isOverdue).toBe(true);
    expect(res.statusLabel).toBe('已逾期 26 日');
  });

  it('今日到期與無效資料防錯', () => {
    const today = calcMaintenanceStatus(
      { id: '3', name: '抽油煙機', lastDoneDate: '2026-11-24', cycleDays: 30 },
      '2026-12-24'
    );
    expect(today.daysRemaining).toBe(0);
    expect(today.statusLabel).toBe('今日到期');
    expect(today.isDueSoon).toBe(true);

    const invalid = calcMaintenanceStatus(
      { id: '4', name: '壞項目', lastDoneDate: '', cycleDays: 0 },
      '2026-12-24'
    );
    expect(invalid.valid).toBe(false);
  });
});
