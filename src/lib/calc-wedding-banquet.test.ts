import { describe, expect, it } from 'vitest';
import { calcWeddingBanquet } from './calc-wedding-banquet';

describe('calcWeddingBanquet', () => {
  it('calculates 10 tables dinner with 12 per table, head tables, drinks, toast, and favors', () => {
    const res = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'dinner',
      tables: 10,
      headTableCount: 2,
      guests: 120,
      nonDrinkerPct: 50,
      perTable: 12,
      includeToast: true,
    });
    expect(res.valid).toBe(true);
    expect(res.totalTables).toBe(10);
    expect(res.totalGuests).toBe(120);
    expect(res.headTables).toBe(2);
    expect(res.guestTables).toBe(8);
    expect(res.drinkerCount).toBe(60);
    expect(res.nonDrinkerCount).toBe(60);
    expect(res.drinkItems.map((d) => d.key)).toEqual(['red', 'white', 'beer', 'soda', 'toast']);
    expect(res.favorRange.min).toBe(120);
    expect(res.favorRange.max).toBe(132);
    // All ranges must be integers
    for (const item of res.drinkItems) {
      expect(Number.isInteger(item.range.min)).toBe(true);
      expect(Number.isInteger(item.range.max)).toBe(true);
      expect(item.range.max).toBeGreaterThanOrEqual(item.range.min);
    }
    expect(res.shareText).toContain('wedding-banquet');
    expect(res.shareText).not.toContain('tables=');
  });

  it('supports by-people mode rounding up to full 12-seat tables', () => {
    const res = calcWeddingBanquet({
      mode: 'by-people',
      session: 'lunch',
      tables: 1,
      headTableCount: 1,
      guests: 100,
      nonDrinkerPct: 60,
      perTable: 12,
    });
    expect(res.valid).toBe(true);
    expect(res.totalTables).toBe(9);
    expect(res.totalGuests).toBe(100);
    expect(res.drinkerCount).toBe(40);
    expect(res.nonDrinkerCount).toBe(60);
  });

  it('calculates lunch drink quantities lower than dinner for same table count', () => {
    const dinner = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'dinner',
      tables: 12,
      headTableCount: 2,
      guests: 144,
      nonDrinkerPct: 50,
      perTable: 12,
    });
    const lunch = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'lunch',
      tables: 12,
      headTableCount: 2,
      guests: 144,
      nonDrinkerPct: 50,
      perTable: 12,
    });
    const dinnerRed = dinner.drinkItems.find((d) => d.key === 'red')!.range.max;
    const lunchRed = lunch.drinkItems.find((d) => d.key === 'red')!.range.max;
    expect(lunchRed).toBeLessThan(dinnerRed);
  });

  it('computes user-entered corkage and banquet budget without hardcoded prices', () => {
    const noPrice = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'dinner',
      tables: 10,
      headTableCount: 2,
      guests: 120,
      nonDrinkerPct: 50,
      perTable: 12,
    });
    expect(noPrice.budget).toBeUndefined();

    const withPrice = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'dinner',
      tables: 10,
      headTableCount: 2,
      guests: 120,
      nonDrinkerPct: 50,
      perTable: 12,
      banquetPricePerTable: 10000,
      corkagePerBottle: 200,
      corkageFreePerTable: 1,
    });
    expect(withPrice.budget).toBeDefined();
    expect(withPrice.budget!.banquetTotal).toBe(100000);
    expect(withPrice.budget!.corkageChargeBottlesMin).toBe(
      Math.max(0, withPrice.wineTotalRange.min - 10)
    );
    expect(withPrice.budget!.corkageTotalMin).toBe(
      withPrice.budget!.corkageChargeBottlesMin * 200
    );
  });

  it('returns invalid error cleanly when tables or guests <= 0', () => {
    const r1 = calcWeddingBanquet({
      mode: 'by-tables',
      session: 'dinner',
      tables: 0,
      headTableCount: 0,
      guests: 0,
      nonDrinkerPct: 50,
      perTable: 12,
    });
    expect(r1.valid).toBe(false);
    expect(r1.heroValue).toBe('—');
    expect(r1.copyText).toBe('');
  });
});
