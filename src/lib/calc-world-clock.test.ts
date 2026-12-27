import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CITY_BY_ID,
  CITY_PRESETS,
  DEFAULT_CITIES,
  buildMeetingTimeline,
  calcFlightArrival,
  formatDiffFromHk,
  getCallStatus,
  getDstInfo,
  getWorldClockRows,
  groupWorldClockRows,
  normalizeSavedCityIds,
  parseHongKongDateTime,
} from './calc-world-clock';

describe('calcWorldClock', () => {
  it('冬季標準時間：香港 2026-12-24 12:00 對應倫敦 04:00(慢香港8小時)、紐約前一日 23:00(慢香港13小時)、東京 13:00(快香港1小時)', () => {
    const dt = parseHongKongDateTime('2026-12-24T12:00');
    expect(dt).not.toBeNull();

    const rows = getWorldClockRows(dt!);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));

    expect(byId.hk.timeText).toBe('12:00');
    expect(byId.hk.dateText).toBe('24/12');
    expect(byId.hk.dayShiftLabel).toBe('當日');
    expect(byId.hk.diffFromHkLabel).toBe('同香港一樣');

    expect(byId.tokyo.timeText).toBe('13:00');
    expect(byId.tokyo.dayShiftLabel).toBe('當日');
    expect(byId.tokyo.diffFromHkLabel).toBe('快香港1小時');

    expect(byId.london.timeText).toBe('04:00');
    expect(byId.london.dayShiftLabel).toBe('當日');
    expect(byId.london.diffFromHkLabel).toBe('慢香港8小時');
    expect(byId.london.dst.isDst).toBe(false);

    expect(byId.ny.timeText).toBe('23:00');
    expect(byId.ny.dayShiftLabel).toBe('前一日');
    expect(byId.ny.diffFromHkLabel).toBe('慢香港13小時');
    expect(byId.ny.dst.isDst).toBe(false);
  });

  it('夏季夏令時間(DST)：香港 2026-07-01 12:00 倫敦 BST 05:00(慢香港7小時)、紐約 00:00(慢香港12小時)', () => {
    const dt = parseHongKongDateTime('2026-07-01T12:00');
    const rows = getWorldClockRows(dt!);
    const byId = Object.fromEntries(rows.map((r) => [r.city.id, r]));

    expect(byId.london.timeText).toBe('05:00');
    expect(byId.london.diffFromHkLabel).toBe('慢香港7小時');
    expect(byId.london.dst.isDst).toBe(true);
    expect(byId.london.dst.nextTransitionDate).not.toBeNull();

    expect(byId.ny.timeText).toBe('00:00');
    expect(byId.ny.dayShiftLabel).toBe('當日');
    expect(byId.ny.diffFromHkLabel).toBe('慢香港12小時');
    expect(byId.ny.dst.isDst).toBe(true);
  });

  it('DST 轉換前後一週顯示警告', () => {
    // London DST ends on 2026-10-25 (last Sunday of October)
    const before = parseHongKongDateTime('2026-10-21T12:00')!;
    const infoBefore = getDstInfo(before, 'Europe/London');
    expect(infoBefore.isDst).toBe(true);
    expect(infoBefore.transitionWarning).toContain('轉冬令');

    const after = parseHongKongDateTime('2026-10-27T12:00')!;
    const infoAfter = getDstInfo(after, 'Europe/London');
    expect(infoAfter.isDst).toBe(false);
    expect(infoAfter.transitionWarning).toContain('剛轉冬令');

    // Hong Kong has no DST
    const hkInfo = getDstInfo(before, 'Asia/Hong_Kong');
    expect(hkInfo.hasDst).toBe(false);
    expect(hkInfo.transitionWarning).toBeNull();
  });

  it('跨日顯示翌日：香港 23:30 對應東京翌日 00:30', () => {
    const dt = parseHongKongDateTime('2026-12-24T23:30');
    const rows = getWorldClockRows(dt!);
    const tokyo = rows.find((r) => r.city.id === 'tokyo')!;
    expect(tokyo.timeText).toBe('00:30');
    expect(tokyo.dayShiftLabel).toBe('翌日');
  });

  it('相對時差文字與勿擾判斷', () => {
    expect(formatDiffFromHk(0)).toBe('同香港一樣');
    expect(formatDiffFromHk(60)).toBe('快香港1小時');
    expect(formatDiffFromHk(-420)).toBe('慢香港7小時');

    expect(getCallStatus(10).level).toBe('ok');
    expect(getCallStatus(21).level).toBe('ok');
    expect(getCallStatus(22).level).toBe('caution');
    expect(getCallStatus(6).level).toBe('caution');
    expect(getCallStatus(2).level).toBe('avoid');
    expect(getCallStatus(2).label).toBe('對方凌晨，唔建議打');
  });

  it('航班抵達跨日計算正確', () => {
    // HK 2026-12-24 23:00 -> London (winter GMT+0, -8h), flight 13h => arrives HK 25/12 12:00, London 25/12 04:00 (翌日)
    const res = calcFlightArrival('2026-12-24T23:00', CITY_BY_ID.london, 13);
    expect(res.valid).toBe(true);
    expect(res.arriveHkDate).toBe('25/12');
    expect(res.arriveHkTime).toBe('12:00');
    expect(res.arriveLocalDate).toBe('25/12');
    expect(res.arriveLocalTime).toBe('04:00');
    expect(res.dayDiffLabel).toBe('翌日(+1日)');

    expect(calcFlightArrival('', CITY_BY_ID.london, 13).valid).toBe(false);
    expect(calcFlightArrival('2026-12-24T23:00', CITY_BY_ID.london, 0).valid).toBe(false);
  });

  it('城市收藏與分組預設永遠保留香港基準置頂', () => {
    expect(DEFAULT_CITIES.length).toBe(8);
    expect(DEFAULT_CITIES[0].id).toBe('hk');
    expect(normalizeSavedCityIds(['tokyo', 'london', 'tokyo', 'invalid'])).toEqual(['hk', 'tokyo', 'london']);
    expect(CITY_PRESETS.some((p) => p.label === '大灣區')).toBe(true);
    expect(CITY_PRESETS.some((p) => p.label === '港人旅遊')).toBe(true);
    expect(CITY_PRESETS.some((p) => p.label === '親友移民')).toBe(true);
    expect(CITY_PRESETS.some((p) => p.label === '商務')).toBe(true);

    const timeline = buildMeetingTimeline(parseHongKongDateTime('2026-12-24T12:00')!, [CITY_BY_ID.hk, CITY_BY_ID.london]);
    expect(timeline.length).toBe(24);
    // HK 17:00 = London 09:00 => both in 09:00-18:00
    expect(timeline[17].allOverlap).toBe(true);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/world-clock.astro'), 'utf8');
    expect(page).toContain('baggage-check');
    expect(page).toContain('trip-budget');
    expect(page).toContain('hotel-cost-calc');
    expect(page).toContain('基準');
    expect(page).not.toContain('公眾假期');
  });

  it('城市分組：同組城市合併、香港置頂、按快到慢排序、夏令動態分組', () => {
    // 大灣區預設全部同香港一樣 => 1組
    const gbaIds = CITY_PRESETS.find((p) => p.id === 'gba')!.cityIds;
    const winter = parseHongKongDateTime('2026-12-24T12:00')!;
    const gbaGroups = groupWorldClockRows(getWorldClockRows(winter, gbaIds.map((id) => CITY_BY_ID[id])));
    expect(gbaGroups.length).toBe(1);
    expect(gbaGroups[0].hasPinned).toBe(true);
    expect(gbaGroups[0].rows[0].city.id).toBe('hk');
    expect(gbaGroups[0].rows.map((r) => r.city.id)).toEqual(['hk', 'shenzhen', 'guangzhou', 'macau']);

    // 預設8地：冬季(悉尼+3、東京/首爾+1、香港/台北0、曼谷-1、倫敦-8、紐約-13) => 6組
    const winterGroups = groupWorldClockRows(getWorldClockRows(winter, DEFAULT_CITIES));
    expect(winterGroups.length).toBe(6);
    expect(winterGroups[0].hasPinned).toBe(true);
    // Remaining groups sorted fastest to slowest: +3, +1, -1, -8, -13
    expect(winterGroups.slice(1).map((g) => g.diffFromHkMinutes)).toEqual([180, 60, -60, -480, -780]);
    expect(winterGroups.find((g) => g.diffFromHkMinutes === 60)!.rows.map((r) => r.city.id)).toEqual(['tokyo', 'seoul']);

    // 夏季：悉尼轉冬令(+2)、倫敦轉夏令(-7)、紐約轉夏令(-12)
    const summer = parseHongKongDateTime('2026-07-01T12:00')!;
    const summerGroups = groupWorldClockRows(getWorldClockRows(summer, DEFAULT_CITIES));
    expect(summerGroups.length).toBe(6);
    expect(summerGroups[0].hasPinned).toBe(true);
    expect(summerGroups.slice(1).map((g) => g.diffFromHkMinutes)).toEqual([120, 60, -60, -420, -720]);
  });

  it('無效日期字串回傳 null', () => {
    expect(parseHongKongDateTime('')).toBeNull();
    expect(parseHongKongDateTime('not-a-date')).toBeNull();
  });
});
