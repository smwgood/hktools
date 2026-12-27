import { describe, it, expect } from 'vitest';
import { getWorldClockRows, parseHongKongDateTime } from './calc-world-clock';

describe('calcWorldClock', () => {
  it('冬季標準時間：香港 2026-12-24 12:00 對應倫敦 04:00、紐約前一日 23:00、東京 13:00', () => {
    const dt = parseHongKongDateTime('2026-12-24T12:00');
    expect(dt).not.toBeNull();

    const rows = getWorldClockRows(dt!);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));

    expect(byId.hk.timeText).toBe('12:00');
    expect(byId.hk.dateText).toBe('24/12');
    expect(byId.hk.dayShiftLabel).toBe('當日');

    expect(byId.tokyo.timeText).toBe('13:00');
    expect(byId.tokyo.dayShiftLabel).toBe('當日');

    expect(byId.london.timeText).toBe('04:00');
    expect(byId.london.dayShiftLabel).toBe('當日');

    expect(byId.ny.timeText).toBe('23:00');
    expect(byId.ny.dayShiftLabel).toBe('前一日');
  });

  it('夏季夏令時間（DST）：香港 2026-07-01 12:00 倫敦為 BST 05:00（非 04:00）', () => {
    const dt = parseHongKongDateTime('2026-07-01T12:00');
    const rows = getWorldClockRows(dt!);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));

    expect(byId.london.timeText).toBe('05:00');
    expect(byId.ny.timeText).toBe('00:00');
    expect(byId.ny.dayShiftLabel).toBe('當日');
  });

  it('跨日顯示翌日：香港 23:30 對應東京翌日 00:30', () => {
    const dt = parseHongKongDateTime('2026-12-24T23:30');
    const rows = getWorldClockRows(dt!);
    const tokyo = rows.find((r) => r.city.id === 'tokyo')!;
    expect(tokyo.timeText).toBe('00:30');
    expect(tokyo.dayShiftLabel).toBe('翌日');
  });

  it('無效日期字串回傳 null', () => {
    expect(parseHongKongDateTime('')).toBeNull();
    expect(parseHongKongDateTime('not-a-date')).toBeNull();
  });
});
