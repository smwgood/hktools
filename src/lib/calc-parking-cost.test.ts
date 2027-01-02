import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildParkingMathSteps,
  buildParkingPlainSteps,
  buildParkingShareText,
  calcParkingCost,
  fmtParkingHKD,
} from './calc-parking-cost';
import { TOOLS, getPublishedTools, SIGNATURE_TOOL_IDS } from '../data/tools';
import { getTagPages } from './taxonomy';

describe('parking-cost calculations & unlisted isolation', () => {
  it('10:00 to 11:20 at $20/hr (60min unit) owes $40 and leave before 12:00', () => {
    const res = calcParkingCost({
      startTime: '10:00',
      endTime: '11:20',
      hourlyRate: 20,
      billingUnit: 60,
      freeMinutes: 0,
    })!;
    expect(res.elapsedMinutes).toBe(80);
    expect(res.billableUnits).toBe(2);
    expect(res.finalFee).toBe(40);
    expect(fmtParkingHKD(res.finalFee)).toBe('$40');
    expect(res.nextJumpTime).toBe('12:00');
    expect(res.leaveBeforeText).toBe('12:00前走唔加錢');
  });

  it('free 15 minutes with 10 minutes parked owes $0', () => {
    const res = calcParkingCost({
      startTime: '14:00',
      endTime: '14:10',
      hourlyRate: 24,
      billingUnit: 60,
      freeMinutes: 15,
    })!;
    expect(res.inFreePeriod).toBe(true);
    expect(res.finalFee).toBe(0);
    expect(fmtParkingHKD(res.finalFee)).toBe('$0');
    expect(res.nextJumpTime).toBe('14:15');
  });

  it('daily cap $100 caps raw $140 down to $100', () => {
    const res = calcParkingCost({
      startTime: '10:00',
      endTime: '16:20',
      hourlyRate: 20,
      billingUnit: 60,
      freeMinutes: 0,
      dailyCap: 100,
    })!;
    expect(res.rawFee).toBe(140);
    expect(res.finalFee).toBe(100);
    expect(res.cappedBy).toBe('daily');
    expect(fmtParkingHKD(res.finalFee)).toBe('$100');
  });

  it('handles cross-midnight correctly and rejects invalid input', () => {
    const res = calcParkingCost({
      startTime: '23:00',
      endTime: '00:40',
      hourlyRate: 20,
      billingUnit: 30,
      freeMinutes: 0,
    })!;
    expect(res.crossMidnight).toBe(true);
    expect(res.elapsedMinutes).toBe(100);
    expect(res.billableUnits).toBe(4);
    expect(res.finalFee).toBe(40);
    expect(res.nextJumpTime).toBe('01:00');

    expect(
      calcParkingCost({ startTime: 'bad', endTime: '12:00', hourlyRate: 20, billingUnit: 60, freeMinutes: 0 })
    ).toBeNull();
  });

  it('share text includes amount and UTM link without license plate', () => {
    const input = {
      startTime: '10:00',
      endTime: '11:20',
      hourlyRate: 20,
      billingUnit: 60 as const,
      freeMinutes: 0,
    };
    const res = calcParkingCost(input)!;
    const share = buildParkingShareText(input, res);
    expect(share).toContain('$40');
    expect(share).toContain('utm_source=share');
    expect(share).not.toMatch(/車牌|AB1234/);
  });

  it('remains unlisted and isolated with zero localStorage or notification reminders', () => {
    const tool = TOOLS.find((t) => t.id === 'parking-cost');
    expect(tool).toBeTruthy();
    expect(tool!.visibility).toBe('unlisted');
    expect(tool!.toolKind).toBe('calculation');
    expect(tool!.foldKind).toBe('dual');
    expect(getPublishedTools().some((t) => t.id === 'parking-cost')).toBe(false);
    expect(SIGNATURE_TOOL_IDS).not.toContain('parking-cost');
    expect(getTagPages().some((t) => t.label === '泊車收費')).toBe(false);
    expect(getTagPages().some((t) => t.label === '停車場')).toBe(false);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/parking-cost.astro'), 'utf8');
    expect(page).not.toContain('localStorage');
    expect(page).not.toContain('Notification');
  });

  it('supports 15-minute meter preset with per-segment rate and zero skipped steps', () => {
    const input = {
      startTime: '10:00',
      endTime: '10:20',
      hourlyRate: 2,
      billingUnit: 15 as const,
      rateMode: 'perUnit' as const,
      freeMinutes: 0,
    };
    const res = calcParkingCost(input)!;
    expect(res.elapsedMinutes).toBe(20);
    expect(res.billableUnits).toBe(2);
    expect(res.unitRate).toBe(2);
    expect(res.finalFee).toBe(4);
    expect(fmtParkingHKD(res.finalFee)).toBe('$4');
    expect(res.nextJumpTime).toBe('10:30');
    expect(res.leaveBeforeText).toBe('10:30前走唔加錢');

    const plain = buildParkingPlainSteps(input, res);
    expect(plain).toContain('咪錶每15分鐘');
    expect(plain).toContain('每段15分鐘收$2');

    const math = buildParkingMathSteps(input, res);
    expect(math).toContain('收費單位：咪錶每15分鐘');
    expect(math).toContain('計費單位=向上進位(20÷15)=2個單位');
    expect(math).toContain('每段收費=$2');
    expect(math).toContain('封頂前金額=2×$2=$4');
  });

  it('uses renamed title everywhere, has meter FAQ, and hardcodes no meter fee table', () => {
    const oldTitle = '泊車幾錢幾點到期';
    const newTitle = '泊車幾錢？幾點夠鐘？';
    const tool = TOOLS.find((t) => t.id === 'parking-cost')!;
    expect(tool.title).toBe(newTitle);
    expect(tool.seoTitle).toBe('泊車幾錢？幾點夠鐘？｜停車場同咪錶收費點計 | 852Kit');

    const files = [
      'src/data/tools.ts',
      'src/lib/calc-parking-cost.ts',
      'src/lib/calc-steps-meta.ts',
      'src/pages/tools/parking-cost.astro',
    ];
    for (const f of files) {
      const content = readFileSync(resolve(process.cwd(), f), 'utf8');
      expect(content).not.toContain(oldTitle);
    }

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/parking-cost.astro'), 'utf8');
    expect(page).toContain('咪錶每15分鐘');
    expect(page).toContain('例子價錢，實際以錶面顯示為準');
    expect(page).toContain('街邊咪錶點計？');
    expect(page).not.toMatch(/中環咪錶|銅鑼灣咪錶|旺角咪錶|咪錶收費表/);
  });
});
