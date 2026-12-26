import { describe, it, expect } from 'vitest';
import {
  calcPaceFromTime,
  calcTimeFromPace,
  formatDuration,
  formatPace,
  toTotalSeconds,
  splitSecondsToHMS,
  splitPaceSecondsToMS,
  normalizePaceInputs,
  buildSplitTable,
  buildRunPaceCopyText,
  buildRunPaceShareText,
} from './calc-run-pace';

describe('calcRunPace', () => {
  it('10K 50分鐘 → 配速5:00/km、時速12 km/h及英里換算', () => {
    const secs = toTotalSeconds(0, 50, 0);
    const res = calcPaceFromTime(10, secs);

    expect(res.valid).toBe(true);
    expect(res.formattedPace).toBe('5:00');
    expect(res.speedKmh).toBe(12);
    expect(res.speedMph).toBeCloseTo(7.46, 2);
    expect(res.formattedPacePerMile).toBe('8:03');
    expect(res.formattedTime).toBe('50:00');
    expect(res.splits.length).toBe(4);
    expect(res.splits[0].formattedTime).toBe('25:00');
  });

  it('模式互通：已知時間計配速 → 切已知配速 → 結果一致', () => {
    const fromTime = calcPaceFromTime(21.0975, toTotalSeconds(1, 50, 0));
    expect(fromTime.valid).toBe(true);

    const { minutes, seconds } = splitPaceSecondsToMS(fromTime.paceSecondsPerKm);
    const fromPace = calcTimeFromPace(21.0975, minutes * 60 + seconds);
    expect(fromPace.valid).toBe(true);
    expect(Math.abs(fromPace.totalSeconds - fromTime.totalSeconds)).toBeLessThanOrEqual(15);

    const hms = splitSecondsToHMS(fromPace.totalSeconds);
    const backToTime = calcPaceFromTime(21.0975, toTotalSeconds(hms.hours, hms.minutes, hms.seconds));
    expect(backToTime.formattedPace).toBe(fromPace.formattedPace);
  });

  it('已知配速6:00/km跑全馬42.195km', () => {
    const res = calcTimeFromPace(42.195, 360);
    expect(res.valid).toBe(true);
    expect(res.formattedPace).toBe('6:00');
    expect(res.speedKmh).toBe(10);
    expect(res.totalSeconds).toBe(15190);
    expect(res.formattedTime).toBe('4:13:10');
  });

  it('配速秒數>=60正確自動進位分鐘', () => {
    expect(normalizePaceInputs(5, 90)).toEqual({ minutes: 6, seconds: 30, carried: true });
    expect(normalizePaceInputs(4, 60)).toEqual({ minutes: 5, seconds: 0, carried: true });
    expect(normalizePaceInputs(5, 45)).toEqual({ minutes: 5, seconds: 45, carried: false });
    expect(formatPace(299.6)).toBe('5:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('空值/0/負數邊界處理並回報錯誤', () => {
    const zeroDist = calcPaceFromTime(0, 1800);
    expect(zeroDist.valid).toBe(false);
    expect(zeroDist.error).toBeTruthy();
    expect(zeroDist.speedKmh).toBe(0);
    expect(zeroDist.formattedPace).toBe('—');
    expect(zeroDist.splits).toEqual([]);

    const zeroTime = calcPaceFromTime(10, 0);
    expect(zeroTime.valid).toBe(false);
    expect(zeroTime.error).toBeTruthy();

    const negPace = calcTimeFromPace(10, -300);
    expect(negPace.valid).toBe(false);
    expect(negPace.error).toBeTruthy();
    expect(negPace.formattedTime).toBe('—');

    const nanTime = calcPaceFromTime(Number.NaN, Number.NaN);
    expect(nanTime.valid).toBe(false);
    expect(Number.isNaN(toTotalSeconds(0, -1, 0))).toBe(true);
  });
});

describe('buildSplitTable', () => {
  it('均速每5km全馬分段表包含半程檢查點並準確抵達終點', () => {
    const rows = buildSplitTable({
      distanceKm: 42.195,
      totalSeconds: 4 * 3600,
      intervalKm: 5,
      strategy: 'even',
    });

    expect(rows.some((r) => r.label.includes('半程'))).toBe(true);
    const last = rows[rows.length - 1];
    expect(last.distanceKm).toBe(42.195);
    expect(last.formattedCumulativeTime).toBe('4:00:00');
  });

  it('負分段後半程明顯快過前半程，總時間維持一致', () => {
    const rows = buildSplitTable({
      distanceKm: 10,
      totalSeconds: 3000, // 50:00
      intervalKm: 5,
      strategy: 'negative',
      negativeSplitPct: 4,
    });

    expect(rows).toHaveLength(2);
    expect(rows[1].segmentPaceSecPerKm).toBeLessThan(rows[0].segmentPaceSecPerKm);
    expect(rows[1].formattedCumulativeTime).toBe('50:00');
  });
});

describe('copy & share text format', () => {
  it('複製文字乾淨無網址；分享文字只包含一次UTM連結', () => {
    const res = calcPaceFromTime(10, 3000);
    const copyText = buildRunPaceCopyText(res, 'find-pace');
    expect(copyText).toContain('10km');
    expect(copyText).toContain('50:00');
    expect(copyText).toContain('5:00 /km');
    expect(copyText).not.toContain('852kit.com');
    expect(copyText).not.toContain('http');

    const shareText = buildRunPaceShareText(res, 'find-pace');
    expect(shareText).toContain('跑步配速與完賽時間換算');
    expect(shareText).toContain('https://www.852kit.com/tools/run-pace/?utm_source=share&utm_medium=referral&utm_campaign=run-pace');
    expect(shareText.match(/852kit\.com/g)?.length).toBe(1);
  });

  it('無效結果時複製與分享文字為空字串', () => {
    const bad = calcPaceFromTime(0, 3000);
    expect(buildRunPaceCopyText(bad, 'find-pace')).toBe('');
    expect(buildRunPaceShareText(bad, 'find-pace')).toBe('');
  });
});
