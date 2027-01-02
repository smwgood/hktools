import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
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
});
