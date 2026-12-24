import { describe, it, expect } from 'vitest';
import { calcPaoExpiry } from './calc-pao-expiry';

describe('calcPaoExpiry', () => {
  it('閏年2月29日加12個月正確夾落2月28日', () => {
    const res = calcPaoExpiry('2024-02-29', 12, '2024-06-01');
    expect(res.valid).toBe(true);
    expect(res.expiryIso).toBe('2025-02-28');
    expect(res.state).toBe('ok');
  });

  it('已過期顯示負數剩餘日數及狀態標籤', () => {
    const res = calcPaoExpiry('2026-01-01', 6, '2026-08-01');
    expect(res.valid).toBe(true);
    expect(res.expiryIso).toBe('2026-07-01');
    expect(res.daysRemaining).toBe(-31);
    expect(res.state).toBe('expired');
    expect(res.statusLabel).toBe('已過期31日');
  });

  it('0或負數月數防錯及快到期判斷', () => {
    expect(calcPaoExpiry('2026-12-01', 0, '2026-12-25').valid).toBe(false);
    expect(calcPaoExpiry('2026-12-01', -6, '2026-12-25').valid).toBe(false);

    const soon = calcPaoExpiry('2026-09-25', 3, '2026-12-10');
    expect(soon.state).toBe('soon');
    expect(soon.daysRemaining).toBe(15);
  });
});
