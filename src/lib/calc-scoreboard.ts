import { buildResultShareText } from './share';

export type ScorePreset = 'badminton-21' | 'table-tennis-11' | 'free';
export type SideKey = 'A' | 'B';

export interface ScorePresetConfig {
  id: ScorePreset;
  label: string;
  target: number | null; // null 代表自由計分
  cap: number | null; // 羽毛球 30 分封頂
  winBy: number; // 須領先分數（一般為 2）
}

export const SCORE_PRESETS: Record<ScorePreset, ScorePresetConfig> = {
  'badminton-21': {
    id: 'badminton-21',
    label: '羽毛球 21 分制',
    target: 21,
    cap: 30,
    winBy: 2,
  },
  'table-tennis-11': {
    id: 'table-tennis-11',
    label: '乒乓波 11 分制',
    target: 11,
    cap: null,
    winBy: 2,
  },
  free: {
    id: 'free',
    label: '自由計分',
    target: null,
    cap: null,
    winBy: 0,
  },
};

export interface ScoreState {
  preset: ScorePreset;
  nameA: string;
  nameB: string;
  scoreA: number;
  scoreB: number;
  server: SideKey;
  swapped: boolean; // true 時畫面左邊顯示 B，右邊顯示 A
}

export interface ScoreStatus {
  winner: SideKey | null;
  isDeuce: boolean;
}

export function createInitialScoreState(preset: ScorePreset = 'badminton-21'): ScoreState {
  return {
    preset,
    nameA: '主場 A',
    nameB: '客場 B',
    scoreA: 0,
    scoreB: 0,
    server: 'A',
    swapped: false,
  };
}

export function evaluateScoreStatus(state: ScoreState): ScoreStatus {
  const cfg = SCORE_PRESETS[state.preset] ?? SCORE_PRESETS.free;
  if (cfg.target === null) {
    return { winner: null, isDeuce: false };
  }

  const a = Math.max(0, Math.floor(state.scoreA));
  const b = Math.max(0, Math.floor(state.scoreB));

  if (cfg.cap !== null) {
    if (a >= cfg.cap) return { winner: 'A', isDeuce: false };
    if (b >= cfg.cap) return { winner: 'B', isDeuce: false };
  }

  if (a >= cfg.target && a - b >= cfg.winBy) {
    return { winner: 'A', isDeuce: false };
  }
  if (b >= cfg.target && b - a >= cfg.winBy) {
    return { winner: 'B', isDeuce: false };
  }

  const isDeuce = a >= cfg.target - 1 && b >= cfg.target - 1 && a === b;
  return { winner: null, isDeuce };
}

export function addScore(state: ScoreState, side: SideKey, delta: number): ScoreState {
  const nextScore = Math.max(
    0,
    Math.floor((side === 'A' ? state.scoreA : state.scoreB) + delta)
  );
  const next: ScoreState = {
    ...state,
    scoreA: side === 'A' ? nextScore : state.scoreA,
    scoreB: side === 'B' ? nextScore : state.scoreB,
  };

  if (delta > 0) {
    if (state.preset === 'badminton-21') {
      // 羽毛球得分方發球
      next.server = side;
    } else if (state.preset === 'table-tennis-11') {
      // 乒乓波每 2 分換發球；10-10 後每 1 分換發球
      const total = next.scoreA + next.scoreB;
      if (next.scoreA >= 10 && next.scoreB >= 10) {
        next.server = state.server === 'A' ? 'B' : 'A';
      } else if (total > 0 && total % 2 === 0) {
        next.server = state.server === 'A' ? 'B' : 'A';
      }
    }
  }

  return next;
}

export function getScoreboardParts(state: ScoreState): {
  title: string;
  scoreLine: string;
  nameA: string;
  nameB: string;
  scoreA: number;
  scoreB: number;
} {
  const nameA = typeof state.nameA === 'string' && state.nameA.trim() ? state.nameA.trim() : '主場 A';
  const nameB = typeof state.nameB === 'string' && state.nameB.trim() ? state.nameB.trim() : '客場 B';
  const scoreA = Number.isFinite(state.scoreA) ? Math.max(0, Math.floor(state.scoreA)) : 0;
  const scoreB = Number.isFinite(state.scoreB) ? Math.max(0, Math.floor(state.scoreB)) : 0;
  const status = evaluateScoreStatus({ ...state, nameA, nameB, scoreA, scoreB });

  const title = status.winner
    ? `比分結果(${status.winner === 'A' ? nameA : nameB}勝出)`
    : '目前比分';
  const scoreLine = `${nameA} ${scoreA}：${scoreB} ${nameB}`;

  return { title, scoreLine, nameA, nameB, scoreA, scoreB };
}

export function buildScoreboardSummary(state: ScoreState): string {
  const { title, scoreLine } = getScoreboardParts(state);
  return `🏆 ${title}\n${scoreLine}`;
}

export function buildScoreboardShareText(state: ScoreState): string {
  const { title, scoreLine } = getScoreboardParts(state);
  return buildResultShareText({
    icon: '🏆',
    title,
    resultText: scoreLine,
    cta: '下次計分用呢個：',
    slug: 'scoreboard',
    url: '/tools/scoreboard/',
  });
}
