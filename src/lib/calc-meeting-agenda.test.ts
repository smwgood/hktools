import { describe, expect, it } from 'vitest';
import { buildAgendaText, calcMeetingAgenda } from './calc-meeting-agenda';

describe('calcMeetingAgenda', () => {
  it('handles empty list safely', () => {
    const res = calcMeetingAgenda('10:00', [], 60);
    expect(res.valid).toBe(false);
    expect(res.items).toEqual([]);
  });

  it('chains agenda items and compares against target minutes', () => {
    const res = calcMeetingAgenda(
      '14:00',
      [
        { id: '1', title: '開場', minutes: 10 },
        { id: '2', title: '備註', minutes: 0 },
        { id: '3', title: '討論', minutes: 35 },
      ],
      60
    );
    expect(res.valid).toBe(true);
    expect(res.totalMinutes).toBe(45);
    expect(res.endTime).toBe('14:45');
    expect(res.diffMinutes).toBe(15);
    expect(res.status).toBe('under');
    expect(res.items[1].startTime).toBe('14:10');
    expect(res.items[1].endTime).toBe('14:10');

    const text = buildAgendaText('每週檢討', '14:00', res);
    expect(text).toContain('14:00-14:10｜開場(10分鐘)');
    expect(text).toContain('總時長：45分鐘');
  });

  it('handles overtime and midnight wraparound', () => {
    const res = calcMeetingAgenda(
      '23:30',
      [
        { id: '1', title: '跨時區同步', minutes: 45 },
        { id: '2', title: '總結', minutes: 20 },
      ],
      60
    );
    expect(res.totalMinutes).toBe(65);
    expect(res.endTime).toBe('00:35');
    expect(res.endNextDay).toBe(true);
    expect(res.diffMinutes).toBe(-5);
    expect(res.status).toBe('over');
    expect(res.items[1].startNextDay).toBe(true);
  });
});
