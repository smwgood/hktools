import { describe, expect, it } from 'vitest';
import {
  buildEqualPreview,
  buildMultiPayerPreview,
  buildSplitBillV2ShareText,
  calcEqualSplitV2,
  calcItemizedSplitV2,
  calcMultiPayerV2,
  formatHkd,
  parseAmountCents,
  parsePeopleCount,
  validateParticipants,
} from './calc-split-bill-v2';

const noAdj = {
  discountMode: 'none' as const,
  discountValue: 0,
  serviceRate: 0,
  serviceBase: 'afterDiscount' as const,
  extras: [],
};

describe('calc-split-bill-v2', () => {
  it('1. equal split: HK$1,000, 4 people, +10% => HK$275 each, others transfer HK$825', () => {
    const res = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      payerName: '阿明',
      adjustments: { ...noAdj, serviceRate: 10 },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(res.ok).toBe(true);
    expect(res.serviceChargeCents).toBe(10000);
    expect(res.billTotalCents).toBe(110000);
    expect(res.perPersonCents).toBe(27500);
    expect(res.payerOwnShareCents).toBe(27500);
    expect(res.othersTotalTransferCents).toBe(82500);
  });

  it('2. HK$888, 3 people, +10% => svc HK$88.80, total HK$976.80, each HK$325.60', () => {
    const res = calcEqualSplitV2({
      subtotalCents: 88800,
      people: 3,
      adjustments: { ...noAdj, serviceRate: 10 },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(res.ok).toBe(true);
    expect(formatHkd(res.serviceChargeCents, true)).toBe('$88.80');
    expect(formatHkd(res.billTotalCents, true)).toBe('$976.80');
    expect(formatHkd(res.perPersonCents, true)).toBe('$325.60');
    expect(formatHkd(res.serviceChargeCents)).toBe('$88.8');
    expect(formatHkd(res.billTotalCents)).toBe('$976.8');
    expect(formatHkd(res.perPersonCents)).toBe('$325.6');
  });

  it('3. HK$100 / 3 exact => 33.34, 33.33, 33.33 sum = 100.00', () => {
    const res = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(res.ok).toBe(true);
    expect(res.sharesCents).toEqual([3334, 3333, 3333]);
    expect(res.sharesCents.reduce((a, b) => a + b, 0)).toBe(10000);
    expect(res.extraCentCount).toBe(1);
    expect(res.diffCents).toBe(0);
  });

  it('4. HK$1,000 20% off: service after discount = HK$880; on original = HK$900', () => {
    const after = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      adjustments: {
        ...noAdj,
        discountMode: 'percent',
        discountValue: 20,
        serviceRate: 10,
        serviceBase: 'afterDiscount',
      },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(after.billTotalCents).toBe(88000);

    const orig = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      adjustments: {
        ...noAdj,
        discountMode: 'percent',
        discountValue: 20,
        serviceRate: 10,
        serviceBase: 'original',
      },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(orig.billTotalCents).toBe(90000);
  });

  it('5. itemized split: 4 people food $800 all, drinks $400 2 people, +10% svc sums exactly to bill total', () => {
    const people = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C' },
      { id: 'd', name: 'D' },
    ];
    const res = calcItemizedSplitV2({
      participants: people,
      items: [
        { id: 'i1', name: '食物', amountCents: 80000, weights: { a: 1, b: 1, c: 1, d: 1 } },
        { id: 'i2', name: '酒水', amountCents: 40000, weights: { a: 1, b: 1, c: 0, d: 0 } },
      ],
      adjustments: { ...noAdj, serviceRate: 10 },
      payerId: 'a',
      rounding: 'exact',
    });
    expect(res.ok).toBe(true);
    expect(res.billTotalCents).toBe(132000);
    expect(res.people.map((p) => p.finalPayableCents)).toEqual([44000, 44000, 22000, 22000]);
    expect(res.people.reduce((s, p) => s + p.finalPayableCents, 0)).toBe(res.billTotalCents);
  });

  it('6. itemized weights: child 0.5, adult 1, birthday 0', () => {
    const people = [
      { id: 'adult', name: '大人' },
      { id: 'child', name: '小童' },
      { id: 'bday', name: '壽星' },
    ];
    const res = calcItemizedSplitV2({
      participants: people,
      items: [
        { id: 'i1', name: '飯局', amountCents: 30000, weights: { adult: 1, child: 0.5, bday: 0 } },
      ],
      adjustments: noAdj,
      payerId: 'adult',
      rounding: 'exact',
    });
    expect(res.ok).toBe(true);
    expect(res.people.map((p) => p.finalPayableCents)).toEqual([20000, 10000, 0]);
  });

  it('7. multi-payer settlement: 3 expenses, 3 payers, net sum 0, transfers settle completely', () => {
    const participants = [
      { id: 'a', name: '阿明' },
      { id: 'b', name: '阿May' },
      { id: 'c', name: '阿強' },
    ];
    const expenses = [
      { id: 'e1', name: '晚飯', amountCents: 90000, payerId: 'a', weights: { a: 1, b: 1, c: 1 } },
      { id: 'e2', name: '的士', amountCents: 18000, payerId: 'b', weights: { a: 1, b: 1, c: 1 } },
      { id: 'e3', name: '甜品', amountCents: 12000, payerId: 'c', weights: { a: 1, b: 1, c: 1 } },
    ];
    const res = calcMultiPayerV2({ participants, expenses });
    expect(res.ok).toBe(true);
    expect(res.totalExpenseCents).toBe(120000);
    expect(res.balances.reduce((s, b) => s + b.netCents, 0)).toBe(0);
    expect(res.balances.map((b) => b.netCents)).toEqual([50000, -22000, -28000]);

    // Apply transfers and verify everyone reaches 0
    const after = new Map(res.balances.map((b) => [b.id, b.netCents]));
    for (const t of res.transfers) {
      expect(t.fromId).not.toBe(t.toId);
      expect(t.amountCents).toBeGreaterThan(0);
      after.set(t.fromId, (after.get(t.fromId) ?? 0) + t.amountCents);
      after.set(t.toId, (after.get(t.toId) ?? 0) - t.amountCents);
    }
    for (const v of after.values()) expect(v).toBe(0);

    const preview = buildMultiPayerPreview(res, expenses, participants);
    expect(preview).toContain('阿強 → 阿明 $280');
    expect(preview).toContain('阿May → 阿明 $220');
    expect(preview).not.toContain('HK$');
    expect(preview).not.toContain('.00');
  });

  it('8. rounding modes: ceil-0.1, ceil-1, ceil-5, round-1 report exact diffs', () => {
    const r01 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-0.1',
      diffOwner: 'payer',
    });
    expect(r01.perPersonCents).toBe(3340);
    expect(r01.diffCents).toBe(20);

    const r1 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-1',
      diffOwner: 'payer',
    });
    expect(r1.perPersonCents).toBe(3400);
    expect(r1.diffCents).toBe(200);

    const r5 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-5',
      diffOwner: 'payer',
    });
    expect(r5.perPersonCents).toBe(3500);
    expect(r5.diffCents).toBe(500);

    const rd1 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'round-1',
      diffOwner: 'host',
    });
    expect(rd1.perPersonCents).toBe(3300);
    expect(rd1.diffCents).toBe(-100);
  });

  it('9. strict validation rejects negative, 0 people, 2.5 people, blank, 3 decimals, empty participants, duplicates', () => {
    expect(parseAmountCents('-100').ok).toBe(false);
    expect(parseAmountCents('').ok).toBe(false);
    expect(parseAmountCents('12.345').ok).toBe(false);
    expect(parseAmountCents('12.34').value).toBe(1234);

    expect(parsePeopleCount('0').ok).toBe(false);
    expect(parsePeopleCount('2.5').ok).toBe(false);
    expect(parsePeopleCount('').ok).toBe(false);
    expect(parsePeopleCount('4').value).toBe(4);

    expect(validateParticipants([{ id: '1', name: 'A' }])).toContain('最少');
    expect(
      validateParticipants([
        { id: '1', name: '阿明' },
        { id: '2', name: '阿明' },
      ])
    ).toContain('重複');
  });

  it('10. copy preview is clean; share text embeds single UTM URL with zero personal data in URL', () => {
    const res = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      payerName: '阿明',
      adjustments: { ...noAdj, serviceRate: 10 },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    const copy = buildEqualPreview(res, { eventTitle: '星期五飯局', payNote: 'FPS: 91234567' });
    expect(copy).toContain('【星期五飯局】');
    expect(copy).toContain('$1,100.00');
    expect(copy).toContain('其他人合共應轉帳：$825.00');
    expect(copy).not.toContain('HK$');
    expect(copy).not.toContain('http');
    expect(copy).not.toContain('852kit');

    const share = buildSplitBillV2ShareText(copy);
    const url = 'https://www.852kit.com/tools/split-bill/?utm_source=share&utm_medium=referral&utm_campaign=split-bill';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    const parsed = new URL(url);
    expect([...parsed.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);
  });

  it('11. formats payer label without duplicating 「付款人(付款人)」', () => {
    const unnamed = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      payerName: '',
      adjustments: { ...noAdj, serviceRate: 10 },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    const unnamedPreview = buildEqualPreview(unnamed);
    expect(unnamedPreview).toContain('付款人：自己份額 $275.00');
    expect(unnamedPreview).not.toContain('付款人(付款人)');
    expect(unnamedPreview).not.toContain('HK$');

    const named = calcEqualSplitV2({
      subtotalCents: 100000,
      people: 4,
      payerName: '阿明',
      adjustments: { ...noAdj, serviceRate: 10 },
      rounding: 'exact',
      diffOwner: 'payer',
    });
    expect(buildEqualPreview(named)).toContain('阿明(付款人)：自己份額 $275.00');
  });

  it('12. non-exact rounding modes omit .00 / .0 and explain diff clearly', () => {
    const ceil1 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-1',
      diffOwner: 'payer',
    });
    const p1 = buildEqualPreview(ceil1);
    expect(p1).toContain('每人份額：$34');
    expect(p1).toContain('其他人合共應轉帳：$68');
    expect(p1).toContain('多收$2(由付款人處理)');
    expect(p1).not.toContain('.00');
    expect(p1).not.toContain('HK$');

    const ceil01 = calcEqualSplitV2({
      subtotalCents: 10000,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-0.1',
      diffOwner: 'payer',
    });
    const p01 = buildEqualPreview(ceil01);
    expect(p01).toContain('$33.4');
    expect(p01).not.toContain('.00');

    const ceil01Exact = calcEqualSplitV2({
      subtotalCents: 10200,
      people: 3,
      adjustments: noAdj,
      rounding: 'ceil-0.1',
      diffOwner: 'payer',
    });
    expect(buildEqualPreview(ceil01Exact)).toContain('每人份額：$34');
    expect(buildEqualPreview(ceil01Exact)).not.toContain('$34.0');
  });
});
