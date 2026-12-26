import { buildResultShareText } from './share';

export type ScorePreset =
  | 'badminton-21'
  | 'table-tennis-11'
  | 'free'
  | 'basketball'
  | 'volleyball'
  | 'football';

export type MatchFormat = 'single' | 'bo3' | 'bo5';
export type SideKey = 'A' | 'B';

export const MAX_TEAM_NAME_LEN = 16;

export interface ScorePresetConfig {
  id: ScorePreset;
  label: string;
  target: number | null;
  cap: number | null;
  winBy: number;
  decidingTarget?: number;
  defaultFormat: MatchFormat;
}

export const SCORE_PRESETS: Record<ScorePreset, ScorePresetConfig> = {
  'badminton-21': {
    id: 'badminton-21',
    label: '羽毛球21分制',
    target: 21,
    cap: 30,
    winBy: 2,
    defaultFormat: 'bo3',
  },
  'table-tennis-11': {
    id: 'table-tennis-11',
    label: '乒乓波11分制',
    target: 11,
    cap: null,
    winBy: 2,
    defaultFormat: 'bo5',
  },
  free: {
    id: 'free',
    label: '自由計分',
    target: null,
    cap: null,
    winBy: 0,
    defaultFormat: 'single',
  },
  basketball: {
    id: 'basketball',
    label: '籃球',
    target: null,
    cap: null,
    winBy: 0,
    defaultFormat: 'single',
  },
  volleyball: {
    id: 'volleyball',
    label: '排球25分制',
    target: 25,
    cap: null,
    winBy: 2,
    decidingTarget: 15,
    defaultFormat: 'bo5',
  },
  football: {
    id: 'football',
    label: '足球',
    target: null,
    cap: null,
    winBy: 0,
    defaultFormat: 'single',
  },
};

export interface SetRecord {
  a: number;
  b: number;
}

export interface PointHistoryEntry {
  side: SideKey;
  prevScoreA: number;
  prevScoreB: number;
  prevServer: SideKey;
}

export interface ScoreState {
  preset: ScorePreset;
  matchFormat: MatchFormat;
  nameA: string;
  nameB: string;
  scoreA: number;
  scoreB: number;
  setsA: number;
  setsB: number;
  setHistory: SetRecord[];
  server: SideKey;
  swapped: boolean;
  pointHistory: PointHistoryEntry[];
  // Optional sport extras
  foulsA: number;
  foulsB: number;
  period: number; // 籃球節數 1-4+ / 足球半場 1-2
  stoppageMin: number; // 足球補時
  yellowA: number;
  yellowB: number;
  redA: number;
  redB: number;
  subsA: number;
  subsB: number;
}

export interface ScoreStatus {
  winner: SideKey | null;
  matchWinner: SideKey | null;
  isDeuce: boolean;
  intervalHint?: string;
  currentTarget: number | null;
}

export function createInitialScoreState(preset: ScorePreset = 'badminton-21'): ScoreState {
  const cfg = SCORE_PRESETS[preset] ?? SCORE_PRESETS['badminton-21'];
  return {
    preset: cfg.id,
    matchFormat: cfg.defaultFormat,
    nameA: '主場A',
    nameB: '客場B',
    scoreA: 0,
    scoreB: 0,
    setsA: 0,
    setsB: 0,
    setHistory: [],
    server: 'A',
    swapped: false,
    pointHistory: [],
    foulsA: 0,
    foulsB: 0,
    period: 1,
    stoppageMin: 0,
    yellowA: 0,
    yellowB: 0,
    redA: 0,
    redB: 0,
    subsA: 0,
    subsB: 0,
  };
}

export function getRequiredSetsToWin(format: MatchFormat): number {
  if (format === 'bo3') return 2;
  if (format === 'bo5') return 3;
  return 1;
}

export function isDecidingSet(state: ScoreState): boolean {
  const need = getRequiredSetsToWin(state.matchFormat);
  return need > 1 && state.setsA === need - 1 && state.setsB === need - 1;
}

export function getCurrentTarget(state: ScoreState): number | null {
  const cfg = SCORE_PRESETS[state.preset] ?? SCORE_PRESETS.free;
  if (cfg.target === null) return null;
  if (state.preset === 'volleyball' && cfg.decidingTarget && isDecidingSet(state)) {
    return cfg.decidingTarget;
  }
  return cfg.target;
}

export function evaluateScoreStatus(state: ScoreState): ScoreStatus {
  const cfg = SCORE_PRESETS[state.preset] ?? SCORE_PRESETS.free;
  const needSets = getRequiredSetsToWin(state.matchFormat);
  const currentTarget = getCurrentTarget(state);

  let matchWinner: SideKey | null = null;
  if (state.setsA >= needSets) matchWinner = 'A';
  else if (state.setsB >= needSets) matchWinner = 'B';

  if (currentTarget === null) {
    return { winner: null, matchWinner, isDeuce: false, currentTarget: null };
  }

  const a = Math.max(0, Math.floor(state.scoreA));
  const b = Math.max(0, Math.floor(state.scoreB));

  let winner: SideKey | null = null;
  if (cfg.cap !== null) {
    if (a >= cfg.cap) winner = 'A';
    else if (b >= cfg.cap) winner = 'B';
  }
  if (!winner) {
    if (a >= currentTarget && a - b >= cfg.winBy) winner = 'A';
    else if (b >= currentTarget && b - a >= cfg.winBy) winner = 'B';
  }

  if (winner) {
    const nextSetsA = state.setsA + (winner === 'A' ? 1 : 0);
    const nextSetsB = state.setsB + (winner === 'B' ? 1 : 0);
    if (nextSetsA >= needSets) matchWinner = 'A';
    else if (nextSetsB >= needSets) matchWinner = 'B';
    return { winner, matchWinner, isDeuce: false, currentTarget };
  }

  const isDeuce = a >= currentTarget - 1 && b >= currentTarget - 1 && a === b;

  let intervalHint: string | undefined;
  if (state.preset === 'badminton-21' && ((a === 11 && b < 11) || (b === 11 && a < 11))) {
    intervalHint = '11分技術暫停/間歇提示';
  } else if (
    state.preset === 'table-tennis-11' &&
    isDecidingSet(state) &&
    ((a === 5 && b < 5) || (b === 5 && a < 5))
  ) {
    intervalHint = '決勝局5分換邊提示';
  }

  return { winner: null, matchWinner, isDeuce, intervalHint, currentTarget };
}

export function addScore(state: ScoreState, side: SideKey, delta: number): ScoreState {
  if (delta === 0) return state;

  const statusBefore = evaluateScoreStatus(state);
  // Lock adding points once current game/set has a winner
  if (delta > 0 && (statusBefore.winner !== null || statusBefore.matchWinner !== null)) {
    return state;
  }

  // Undo last point when decrementing (-1) so table-tennis serve rights revert cleanly!
  if (delta < 0) {
    const lastIdx = (() => {
      for (let i = state.pointHistory.length - 1; i >= 0; i--) {
        if (state.pointHistory[i].side === side) return i;
      }
      return -1;
    })();

    if (delta === -1 && lastIdx !== -1 && lastIdx === state.pointHistory.length - 1) {
      const entry = state.pointHistory[lastIdx];
      return {
        ...state,
        scoreA: entry.prevScoreA,
        scoreB: entry.prevScoreB,
        server: entry.prevServer,
        pointHistory: state.pointHistory.slice(0, -1),
      };
    }

    const nextScore = Math.max(
      0,
      Math.floor((side === 'A' ? state.scoreA : state.scoreB) + delta)
    );
    const next: ScoreState = {
      ...state,
      scoreA: side === 'A' ? nextScore : state.scoreA,
      scoreB: side === 'B' ? nextScore : state.scoreB,
    };

    // Deterministic serve fallback for table tennis if pointHistory didn't match top entry
    if (state.preset === 'table-tennis-11') {
      const total = next.scoreA + next.scoreB;
      if (total >= 20) {
        next.server = state.server === 'A' ? 'B' : 'A';
      } else if ((state.scoreA + state.scoreB) % 2 === 0 && total < state.scoreA + state.scoreB) {
        next.server = state.server === 'A' ? 'B' : 'A';
      }
    }
    return next;
  }

  const nextScore = Math.max(
    0,
    Math.floor((side === 'A' ? state.scoreA : state.scoreB) + delta)
  );
  const historyEntry: PointHistoryEntry = {
    side,
    prevScoreA: state.scoreA,
    prevScoreB: state.scoreB,
    prevServer: state.server,
  };

  const next: ScoreState = {
    ...state,
    scoreA: side === 'A' ? nextScore : state.scoreA,
    scoreB: side === 'B' ? nextScore : state.scoreB,
    pointHistory: [...state.pointHistory, historyEntry].slice(-200),
  };

  if (state.preset === 'badminton-21' || state.preset === 'volleyball') {
    next.server = side;
  } else if (state.preset === 'table-tennis-11') {
    const total = next.scoreA + next.scoreB;
    if (next.scoreA >= 10 && next.scoreB >= 10) {
      next.server = state.server === 'A' ? 'B' : 'A';
    } else if (total > 0 && total % 2 === 0) {
      next.server = state.server === 'A' ? 'B' : 'A';
    }
  }

  return next;
}

export function startNextSet(state: ScoreState): ScoreState {
  const status = evaluateScoreStatus(state);
  if (!status.winner) return state;

  const updatedHistory: SetRecord[] = [
    ...state.setHistory,
    { a: state.scoreA, b: state.scoreB },
  ];
  const nextSetsA = state.setsA + (status.winner === 'A' ? 1 : 0);
  const nextSetsB = state.setsB + (status.winner === 'B' ? 1 : 0);

  return {
    ...state,
    scoreA: 0,
    scoreB: 0,
    setsA: nextSetsA,
    setsB: nextSetsB,
    setHistory: updatedHistory,
    server: status.winner,
    swapped: !state.swapped, // 下一局自動換邊
    pointHistory: [],
  };
}

export function getDisplayPair(state: ScoreState): {
  leftKey: SideKey;
  rightKey: SideKey;
  leftName: string;
  rightName: string;
  leftScore: number;
  rightScore: number;
  leftSets: number;
  rightSets: number;
} {
  const nameA = typeof state.nameA === 'string' && state.nameA.trim() ? state.nameA.trim() : '主場A';
  const nameB = typeof state.nameB === 'string' && state.nameB.trim() ? state.nameB.trim() : '客場B';
  const scoreA = Number.isFinite(state.scoreA) ? Math.max(0, Math.floor(state.scoreA)) : 0;
  const scoreB = Number.isFinite(state.scoreB) ? Math.max(0, Math.floor(state.scoreB)) : 0;

  if (state.swapped) {
    return {
      leftKey: 'B',
      rightKey: 'A',
      leftName: nameB,
      rightName: nameA,
      leftScore: scoreB,
      rightScore: scoreA,
      leftSets: state.setsB,
      rightSets: state.setsA,
    };
  }
  return {
    leftKey: 'A',
    rightKey: 'B',
    leftName: nameA,
    rightName: nameB,
    leftScore: scoreA,
    rightScore: scoreB,
    leftSets: state.setsA,
    rightSets: state.setsB,
  };
}

export function getScoreboardParts(state: ScoreState): {
  title: string;
  scoreLine: string;
  setsLine?: string;
  nameA: string;
  nameB: string;
  scoreA: number;
  scoreB: number;
} {
  const cfg = SCORE_PRESETS[state.preset] ?? SCORE_PRESETS.free;
  const nameA = typeof state.nameA === 'string' && state.nameA.trim() ? state.nameA.trim() : '主場A';
  const nameB = typeof state.nameB === 'string' && state.nameB.trim() ? state.nameB.trim() : '客場B';
  const scoreA = Number.isFinite(state.scoreA) ? Math.max(0, Math.floor(state.scoreA)) : 0;
  const scoreB = Number.isFinite(state.scoreB) ? Math.max(0, Math.floor(state.scoreB)) : 0;
  const status = evaluateScoreStatus({ ...state, nameA, nameB, scoreA, scoreB });

  const winnerSide = status.winner ?? status.matchWinner;
  const title = winnerSide
    ? `比分結果(${winnerSide === 'A' ? nameA : nameB}勝出)`
    : `${cfg.label}比分`;

  const scoreLine = `${nameA} ${scoreA}：${scoreB} ${nameB}`;

  let setsLine: string | undefined;
  if (state.setHistory.length > 0 || state.setsA > 0 || state.setsB > 0) {
    const setsList = state.setHistory.map((s) => `${s.a}:${s.b}`).join('、');
    const totalA = state.setsA + (status.winner === 'A' ? 1 : 0);
    const totalB = state.setsB + (status.winner === 'B' ? 1 : 0);
    setsLine = setsList
      ? `局數 ${totalA}：${totalB}(每局：${setsList})`
      : `局數 ${totalA}：${totalB}`;
  }

  return { title, scoreLine, setsLine, nameA, nameB, scoreA, scoreB };
}

export function buildScoreboardSummary(state: ScoreState): string {
  const { title, scoreLine, setsLine } = getScoreboardParts(state);
  return setsLine ? `🏆 ${title}\n${scoreLine}\n${setsLine}` : `🏆 ${title}\n${scoreLine}`;
}

export function buildScoreboardShareText(state: ScoreState): string {
  const { title, scoreLine, setsLine } = getScoreboardParts(state);
  const resultText = setsLine ? `${scoreLine}\n${setsLine}` : scoreLine;
  return buildResultShareText({
    icon: '🏆',
    title,
    resultText,
    cta: '下次計分用呢個：',
    slug: 'scoreboard',
    url: '/tools/scoreboard/',
  });
}
