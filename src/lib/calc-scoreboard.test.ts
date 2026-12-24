import { describe, it, expect } from 'vitest';
import {
  createInitialScoreState,
  evaluateScoreStatus,
  addScore,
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
});
