import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CHECKLIST,
  SEAT_ZONES,
  VENUES,
  buildConcertSummary,
  formatLastTrainNote,
} from './calc-concert-checklist';

describe('calcConcertChecklist', () => {
  it('covers all 5 HK venue types and 5 seat zones', () => {
    expect(VENUES.map((v) => v.shortLabel)).toEqual(['紅館', '亞博', '啟德', '九展', '麥花臣']);
    expect(SEAT_ZONES).toHaveLength(5);
    expect(SEAT_ZONES.some((z) => z.isStanding)).toBe(true);
    expect(SEAT_ZONES.some((z) => !z.isStanding)).toBe(true);
  });

  it('builds summary and privacy-safe share text with disclaimer', () => {
    const res = buildConcertSummary('hk-coliseum', 'seated-low', 3, DEFAULT_CHECKLIST.length);
    expect(res.heroTitle).toBe('紅館・坐位(下層/近台)');
    expect(res.heroSub).toContain('3/');
    expect(res.shareText).toContain('以主辦單位最新公布為準');
    expect(res.shareText).toContain('concert-checklist');
    expect(res.shareText).not.toContain('lastTrain=');
  });

  it('formats user-entered last train note without hardcoded schedules', () => {
    expect(formatLastTrainNote('')).toContain('請按當晚港鐵/巴士官方公布自行輸入');
    expect(formatLastTrainNote('23:40')).toContain('23:40');
    expect(formatLastTrainNote('23:40')).toContain('非官方班次');
  });
});
