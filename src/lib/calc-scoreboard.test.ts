import { describe, it, expect } from 'vitest';
import {
  createInitialScoreState,
  evaluateScoreStatus,
  addScore,
  startNextSet,
  getDisplayPair,
  buildScoreboardSummary,
  buildScoreboardShareText,
} from './calc-scoreboard';

describe('calcScoreboard v2', () => {
  it('1. 羽毛球 21 分制：Deuce、30 分封頂、勝出即鎖定唔可以再加分', () => {
    let s = createInitialScoreState('badminton-21');
    s.scoreA = 20;
    s.scoreB = 18;
    s = addScore(s, 'A', 1); // 21-18 win
    expect(s.scoreA).toBe(21);
    expect(evaluateScoreStatus(s).winner).toBe('A');

    // Locked after win: cannot increment to 22-18 or 22-20!
    const locked = addScore(s, 'A', 1);
    expect(locked.scoreA).toBe(21);

    // 20-20 Deuce
    const deuce = { ...createInitialScoreState('badminton-21'), scoreA: 20, scoreB: 20 };
    expect(evaluateScoreStatus(deuce).isDeuce).toBe(true);

    // 29-29 -> 30-29 cap win & lock
    let cap = { ...createInitialScoreState('badminton-21'), scoreA: 29, scoreB: 29 };
    cap = addScore(cap, 'A', 1);
    expect(cap.scoreA).toBe(30);
    expect(evaluateScoreStatus(cap).winner).toBe('A');
    expect(addScore(cap, 'A', 1).scoreA).toBe(30);

    // 11-point interval hint
    const mid = { ...createInitialScoreState('badminton-21'), scoreA: 11, scoreB: 7 };
    expect(evaluateScoreStatus(mid).intervalHint).toContain('11分');
  });

  it('2. 乒乓球 11 分制：每 2 分換發球，減分同步回復發球權', () => {
    let s = createInitialScoreState('table-tennis-11');
    expect(s.server).toBe('A');
    s = addScore(s, 'A', 1); // 1-0, still A
    expect(s.server).toBe('A');
    s = addScore(s, 'A', 1); // 2-0, switches to B
    expect(s.server).toBe('B');

    // Decrement back to 1-0 -> serve reverts to A!
    s = addScore(s, 'A', -1);
    expect(s.scoreA).toBe(1);
    expect(s.server).toBe('A');

    // 10-10 Deuce every 1 point
    s = { ...createInitialScoreState('table-tennis-11'), scoreA: 10, scoreB: 10, server: 'A' };
    s = addScore(s, 'B', 1);
    expect(s.server).toBe('B');
    s = addScore(s, 'B', 1); // 10-12 win
    expect(evaluateScoreStatus(s).winner).toBe('B');
    expect(addScore(s, 'B', 1).scoreB).toBe(12); // locked
  });

  it('3. 局數同下一局自動換邊，紀錄每局比分歷史', () => {
    let s = createInitialScoreState('badminton-21');
    s.scoreA = 20;
    s.scoreB = 18;
    s = addScore(s, 'A', 1);
    expect(s.swapped).toBe(false);

    s = startNextSet(s);
    expect(s.scoreA).toBe(0);
    expect(s.scoreB).toBe(0);
    expect(s.setsA).toBe(1);
    expect(s.setsB).toBe(0);
    expect(s.setHistory).toEqual([{ a: 21, b: 18 }]);
    expect(s.swapped).toBe(true);
  });

  it('4. 換邊後左右次序一致', () => {
    let s = createInitialScoreState('badminton-21');
    s.nameA = '紅隊';
    s.nameB = '藍隊';
    s.scoreA = 15;
    s.scoreB = 12;
    s.swapped = true;

    const pair = getDisplayPair(s);
    expect(pair.leftName).toBe('藍隊');
    expect(pair.leftScore).toBe(12);
    expect(pair.rightName).toBe('紅隊');
    expect(pair.rightScore).toBe(15);
  });

  it('5. 籃球 +1/+2/+3；排球 25 分與決勝局 15 分', () => {
    let bb = createInitialScoreState('basketball');
    bb = addScore(bb, 'A', 3);
    bb = addScore(bb, 'A', 2);
    bb = addScore(bb, 'A', 1);
    expect(bb.scoreA).toBe(6);

    let vb = createInitialScoreState('volleyball');
    vb.scoreA = 24;
    vb.scoreB = 22;
    vb = addScore(vb, 'A', 1);
    expect(evaluateScoreStatus(vb).winner).toBe('A');

    // Deciding set (2-2 in bo5) target is 15!
    let vb5 = { ...createInitialScoreState('volleyball'), setsA: 2, setsB: 2, scoreA: 14, scoreB: 12 };
    expect(evaluateScoreStatus(vb5).currentTarget).toBe(15);
    vb5 = addScore(vb5, 'A', 1);
    expect(evaluateScoreStatus(vb5).winner).toBe('A');
  });

  it('6. 複製與分享格式：包模式、隊名、每局比分、總局數；URL 無隊名', () => {
    let s = createInitialScoreState('badminton-21');
    s.nameA = '紅隊';
    s.nameB = '藍隊';
    s.setsA = 1;
    s.setsB = 0;
    s.setHistory = [{ a: 21, b: 18 }];
    s.scoreA = 15;
    s.scoreB = 12;

    const copy = buildScoreboardSummary(s);
    expect(copy).toContain('羽毛球21分制');
    expect(copy).toContain('紅隊 15：12 藍隊');
    expect(copy).toContain('局數 1：0(每局：21:18)');
    expect(copy).not.toContain('http');

    const share = buildScoreboardShareText(s);
    expect(share).toContain(
      'https://www.852kit.com/tools/scoreboard/?utm_source=share&utm_medium=referral&utm_campaign=scoreboard'
    );
    const urlMatch = share.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    expect(new URL(urlMatch![0]).search).toBe(
      '?utm_source=share&utm_medium=referral&utm_campaign=scoreboard'
    );
    expect(urlMatch![0]).not.toContain('紅隊');
  });
});
