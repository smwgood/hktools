import { describe, it, expect } from 'vitest';
import {
  createInitialScoreState,
  evaluateScoreStatus,
  addScore,
  buildScoreboardSummary,
  buildScoreboardShareText,
} from './calc-scoreboard';

describe('calcScoreboard', () => {
  it('羽毛球 21 分制：正常勝出、Deuce 同 30 分封頂', () => {
    let s = createInitialScoreState('badminton-21');
    s.scoreA = 20;
    s.scoreB = 18;
    s = addScore(s, 'A', 1);
    expect(s.scoreA).toBe(21);
    expect(s.server).toBe('A');
    expect(evaluateScoreStatus(s).winner).toBe('A');

    // 20-20 Deuce
    const deuce = { ...s, scoreA: 20, scoreB: 20 };
    expect(evaluateScoreStatus(deuce)).toEqual({ winner: null, isDeuce: true });

    // 21-20 未分勝負
    expect(evaluateScoreStatus({ ...s, scoreA: 21, scoreB: 20 }).winner).toBeNull();

    // 29-29 -> 30-29 封頂勝出
    expect(evaluateScoreStatus({ ...s, scoreA: 30, scoreB: 29 }).winner).toBe('A');
  });

  it('乒乓波 11 分制：每 2 分換發球及 10-10 後每分換發球', () => {
    let s = createInitialScoreState('table-tennis-11');
    expect(s.server).toBe('A');
    s = addScore(s, 'A', 1); // 1-0
    expect(s.server).toBe('A');
    s = addScore(s, 'A', 1); // 2-0 -> 換 B
    expect(s.server).toBe('B');

    // 10-10 Deuce 後每分換
    s = { ...s, scoreA: 10, scoreB: 10, server: 'A' };
    s = addScore(s, 'B', 1);
    expect(s.server).toBe('B');
    expect(evaluateScoreStatus(s).winner).toBeNull();

    s = addScore(s, 'B', 1); // 10-12
    expect(evaluateScoreStatus(s).winner).toBe('B');
  });

  it('減分唔會低過 0，自由計分無勝出提示', () => {
    let s = createInitialScoreState('free');
    s = addScore(s, 'A', -5);
    expect(s.scoreA).toBe(0);

    s.scoreA = 99;
    s.scoreB = 10;
    expect(evaluateScoreStatus(s)).toEqual({ winner: null, isDeuce: false });
  });

  it('乾淨複製與分享文字：包含即時隊名與比分、無多餘連結、空白隊名防錯、勝出與重設更新', () => {
    const ongoing = {
      ...createInitialScoreState('badminton-21'),
      nameA: '紅隊',
      nameB: '藍隊',
      scoreA: 15,
      scoreB: 12,
    };
    const copy = buildScoreboardSummary(ongoing);
    expect(copy).toBe('🏆 目前比分\n紅隊 15：12 藍隊');
    expect(copy).not.toContain('852kit');
    expect(copy).not.toContain('http');

    const share = buildScoreboardShareText(ongoing);
    expect(share).toContain('🏆 目前比分\n紅隊 15：12 藍隊');
    expect(share).toContain('下次計分用呢個：');
    const url = 'https://www.852kit.com/tools/scoreboard/?utm_source=share&utm_medium=referral&utm_campaign=scoreboard';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    expect(share).not.toContain('紅隊&');
    expect(share).not.toContain('scoreA=');
    const parsedUrl = new URL(url);
    expect([...parsedUrl.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);

    // 勝出後更新
    const won = { ...ongoing, scoreA: 21, scoreB: 18 };
    const wonCopy = buildScoreboardSummary(won);
    expect(wonCopy).toBe('🏆 比分結果(紅隊勝出)\n紅隊 21：18 藍隊');
    expect(buildScoreboardShareText(won)).toContain('比分結果(紅隊勝出)');

    // 空白隊名 fallback
    const blankNames = { ...won, nameA: '   ', nameB: '' };
    const blankCopy = buildScoreboardSummary(blankNames);
    expect(blankCopy).toContain('主場 A');
    expect(blankCopy).toContain('客場 B');
    expect(blankCopy).not.toContain('undefined');
    expect(blankCopy).not.toContain('null');

    // 重設後反映 0:0
    const reset = createInitialScoreState('badminton-21');
    expect(buildScoreboardSummary(reset)).toBe('🏆 目前比分\n主場 A 0：0 客場 B');
  });
});
