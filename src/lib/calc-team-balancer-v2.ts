import { buildResultShareText } from './share';

export type PlayerPosition = 'GK' | '前鋒' | '中場' | '後衛';

export interface ParsedPlayer {
  id: string;
  name: string;
  rating: number | null; // 1..5 or null
  position: PlayerPosition | null;
  late: boolean;
  rawLine: string;
}

export interface RosterParseError {
  lineNumber: number;
  rawLine: string;
  message: string;
}

export interface RosterParseResult {
  active: ParsedPlayer[];
  subs: ParsedPlayer[];
  absent: ParsedPlayer[];
  suspectedNonNames: Array<{ lineNumber: number; rawLine: string }>;
  duplicates: string[]; // case-insensitive duplicate keys/names
  errors: RosterParseError[];
  ignoredLines: number;
  summary: {
    activeCount: number;
    subCount: number;
    absentCount: number;
    duplicateCount: number;
    ignoredCount: number;
  };
}

export interface TeamStatsV2 {
  count: number;
  totalRating: number;
  ratedCount: number;
  avgRating: number | null;
  gkCount: number;
  positionCounts: Record<PlayerPosition, number>;
  lateNames: string[];
}

export interface TeamGroupV2 {
  index: number;
  name: string;
  members: ParsedPlayer[];
  stats: TeamStatsV2;
}

export interface TeamBalanceV2Result {
  ok: boolean;
  error?: string;
  warning?: string;
  teamCount: number;
  totalPlayers: number;
  balancedByRating: boolean;
  teams: TeamGroupV2[];
  gkShortageTeams: string[];
}

export type RngFn = () => number;

export function createCryptoRng(): RngFn {
  return () => {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  };
}

function normalizePos(token: string): PlayerPosition | null {
  const t = token.trim().toUpperCase();
  if (t === 'GK' || t === '龍門' || t === '守門員') return 'GK';
  if (t === '前鋒') return '前鋒';
  if (t === '中場') return '中場';
  if (t === '後衛') return '後衛';
  return null;
}

function isSuspectedHeader(line: string): boolean {
  return /(https?:\/\/|星期[一二三四五六日天]|體育館|球場|波場|日期|時間|\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}:\d{2})/.test(line);
}

function isDividerLine(line: string): boolean {
  return /^[\s\-=*_—–]+$/.test(line) && /[\-=*_—–]/.test(line);
}

function parseSinglePlayerToken(
  token: string,
  lineNumber: number,
  idPrefix: string,
  idx: number
): { player?: ParsedPlayer; error?: RosterParseError } {
  let s = token.replace(/\u3000/g, ' ').trim();
  // Strip trailing/inline status symbols
  s = s.replace(/[✅❌☑️✔️👍⚠️🔥⭐]+/g, ' ').trim();
  if (!s) return {};

  let late = false;
  if (/[\(（]?\s*遲到\s*[\)）]?/.test(s)) {
    late = true;
    s = s.replace(/[\(（]?\s*遲到\s*[\)）]?/g, ' ').trim();
  }

  let rating: number | null = null;
  // Look for rating marker *<val> (not leading bullet)
  const ratingMatch = s.match(/\*([^\s,，、;/]+)/);
  if (ratingMatch) {
    const rRaw = ratingMatch[1];
    if (!/^[1-5]$/.test(rRaw)) {
      return {
        error: {
          lineNumber,
          rawLine: token.trim(),
          message: `第${lineNumber}行評級「*${rRaw}」無效，只接受1至5整數。`,
        },
      };
    }
    rating = parseInt(rRaw, 10);
    s = s.replace(ratingMatch[0], ' ').trim();
  }

  let position: PlayerPosition | null = null;
  const posRegex = /(?:^|\s)(GK|gk|龍門|守門員|前鋒|中場|後衛)(?=\s|$)/i;
  const posMatch = s.match(posRegex);
  if (posMatch) {
    position = normalizePos(posMatch[1]);
    s = s.replace(posMatch[0], ' ').trim();
  }

  const name = s.replace(/\s+/g, ' ').trim();
  if (!name) return {};

  return {
    player: {
      id: `${idPrefix}-${idx}-${name.toLowerCase()}`,
      name,
      rating,
      position,
      late,
      rawLine: token.trim(),
    },
  };
}

export function parseRoster(raw: string): RosterParseResult {
  const active: ParsedPlayer[] = [];
  const subs: ParsedPlayer[] = [];
  const absent: ParsedPlayer[] = [];
  const suspectedNonNames: Array<{ lineNumber: number; rawLine: string }> = [];
  const errors: RosterParseError[] = [];
  let ignoredLines = 0;

  if (!raw || !raw.trim()) {
    return {
      active,
      subs,
      absent,
      suspectedNonNames,
      duplicates: [],
      errors,
      ignoredLines,
      summary: {
        activeCount: 0,
        subCount: 0,
        absentCount: 0,
        duplicateCount: 0,
        ignoredCount: 0,
      },
    };
  }

  const lines = raw.split(/\r?\n/);
  let currentBucket: 'active' | 'sub' | 'absent' = 'active';
  let seq = 0;

  lines.forEach((rawLine, lineIdx) => {
    const lineNumber = lineIdx + 1;
    let line = rawLine.replace(/\u3000/g, ' ').trim();
    if (!line || isDividerLine(line)) {
      ignoredLines += 1;
      return;
    }

    // Section prefix check: 後備： / 請假： / 缺席： / 唔嚟：
    let bucket: 'active' | 'sub' | 'absent' = 'active';
    const subPrefix = line.match(/^(?:後備|候補|替補)\s*[:：]\s*(.*)$/);
    const absPrefix = line.match(/^(?:請假|缺席|唔嚟|不克出席|cancel)\s*[:：]\s*(.*)$/i);
    if (subPrefix) {
      bucket = 'sub';
      currentBucket = 'sub';
      line = subPrefix[1].trim();
      if (!line) return;
    } else if (absPrefix) {
      bucket = 'absent';
      currentBucket = 'absent';
      line = absPrefix[1].trim();
      if (!line) return;
    } else {
      bucket = 'active';
      // Strip leading list numbering or bullet (1. / 2) / - / •)
      line = line.replace(/^(?:\d+[\.\)、\)]\s*|[-•·]\s*)/, '').trim();
      if (!line) {
        ignoredLines += 1;
        return;
      }
      if (isSuspectedHeader(line) && !line.includes('*')) {
        suspectedNonNames.push({ lineNumber, rawLine: rawLine.trim() });
        ignoredLines += 1;
        return;
      }
      // Inline absent marker
      if (/[\(（]?\s*(?:請假|缺席|唔嚟)\s*[\)）]?/.test(line)) {
        bucket = 'absent';
        line = line.replace(/[\(（]?\s*(?:請假|缺席|唔嚟)\s*[\)）]?/g, ' ').trim();
      }
    }

    const tokens = line
      .split(/[,，、;；\/]+/)
      .map((t) => t.trim())
      .filter((t) => {
        if (!t || isDividerLine(t)) {
          if (t && isDividerLine(t)) ignoredLines += 1;
          return false;
        }
        return true;
      });

    for (const tok of tokens) {
      seq += 1;
      const cleanedTok = tok.replace(/^(?:\d+[\.\)、\)]\s*|[-•·]\s*)/, '').trim();
      if (!cleanedTok) {
        ignoredLines += 1;
        continue;
      }
      const res = parseSinglePlayerToken(cleanedTok, lineNumber, 'pl', seq);
      if (res.error) {
        errors.push(res.error);
        continue;
      }
      if (!res.player) {
        ignoredLines += 1;
        continue;
      }
      if (bucket === 'sub') subs.push(res.player);
      else if (bucket === 'absent') absent.push(res.player);
      else active.push(res.player);
    }
  });

  // Duplicate detection (case-insensitive) within active list
  const seen = new Map<string, number>();
  const duplicates: string[] = [];
  for (const p of active) {
    const key = p.name.trim().toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 2) duplicates.push(p.name);
  }

  return {
    active,
    subs,
    absent,
    suspectedNonNames,
    duplicates,
    errors,
    ignoredLines,
    summary: {
      activeCount: active.length,
      subCount: subs.length,
      absentCount: absent.length,
      duplicateCount: duplicates.length,
      ignoredCount: ignoredLines,
    },
  };
}

export function dedupeActiveRoster(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const isSubOrAbs = /^(?:後備|候補|替補|請假|缺席|唔嚟)\s*[:：]/.test(trimmed);
    if (isSubOrAbs) {
      out.push(trimmed);
      continue;
    }
    const parsed = parseRoster(trimmed);
    if (parsed.active.length === 1) {
      const key = parsed.active[0].name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(trimmed);
  }
  return out.join('\n');
}

export function computeTeamStats(members: ParsedPlayer[]): TeamStatsV2 {
  let totalRating = 0;
  let ratedCount = 0;
  let gkCount = 0;
  const positionCounts: Record<PlayerPosition, number> = {
    GK: 0,
    前鋒: 0,
    中場: 0,
    後衛: 0,
  };
  const lateNames: string[] = [];

  for (const m of members) {
    if (m.rating !== null) {
      totalRating += m.rating;
      ratedCount += 1;
    }
    if (m.position) {
      positionCounts[m.position] += 1;
      if (m.position === 'GK') gkCount += 1;
    }
    if (m.late) lateNames.push(m.name);
  }

  return {
    count: members.length,
    totalRating,
    ratedCount,
    avgRating: ratedCount > 0 ? Math.round((totalRating / ratedCount) * 10) / 10 : null,
    gkCount,
    positionCounts,
    lateNames,
  };
}

function shuffle<T>(arr: T[], rng: RngFn): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function balanceTeamsV2(
  players: ParsedPlayer[],
  teamCount: number,
  opts?: {
    teamNames?: string[];
    lockedTeamById?: Record<string, number>;
    rng?: RngFn;
  }
): TeamBalanceV2Result {
  const k = Math.min(4, Math.max(2, Math.floor(Number.isFinite(teamCount) ? teamCount : 2)));
  const rng = opts?.rng ?? createCryptoRng();
  const defaultNames = ['A隊', 'B隊', 'C隊', 'D隊'];
  const names = Array.from({ length: k }, (_, i) => opts?.teamNames?.[i]?.trim() || defaultNames[i]);

  if (players.length === 0) {
    return {
      ok: false,
      error: '請先輸入球員名單。',
      teamCount: k,
      totalPlayers: 0,
      balancedByRating: false,
      teams: [],
      gkShortageTeams: [],
    };
  }

  if (players.length < k) {
    return {
      ok: false,
      error: `只有${players.length}人，唔夠分成${k}隊。請減少隊數或加入更多球員。`,
      teamCount: k,
      totalPlayers: players.length,
      balancedByRating: false,
      teams: [],
      gkShortageTeams: [],
    };
  }

  // Target capacities: differ by at most 1
  const baseCap = Math.floor(players.length / k);
  const extra = players.length % k;
  const maxCaps = Array.from({ length: k }, (_, i) => baseCap + (i < extra ? 1 : 0));

  const teamMembers: ParsedPlayer[][] = Array.from({ length: k }, () => []);
  const lockedMap = opts?.lockedTeamById ?? {};
  const unlocked: ParsedPlayer[] = [];

  for (const p of players) {
    const lockIdx = lockedMap[p.id];
    if (typeof lockIdx === 'number' && lockIdx >= 0 && lockIdx < k && teamMembers[lockIdx].length < maxCaps[lockIdx]) {
      teamMembers[lockIdx].push(p);
    } else {
      unlocked.push(p);
    }
  }

  const hasRatings = players.some((p) => p.rating !== null);
  const gks = shuffle(
    unlocked.filter((p) => p.position === 'GK'),
    rng
  );
  const nonGks = shuffle(
    unlocked.filter((p) => p.position !== 'GK'),
    rng
  );

  // Assign GKs first to teams with fewest GKs and remaining capacity
  for (const gk of gks) {
    const candidates = Array.from({ length: k }, (_, i) => i).filter(
      (i) => teamMembers[i].length < maxCaps[i]
    );
    if (candidates.length === 0) break;
    candidates.sort((a, b) => {
      const gkA = teamMembers[a].filter((m) => m.position === 'GK').length;
      const gkB = teamMembers[b].filter((m) => m.position === 'GK').length;
      if (gkA !== gkB) return gkA - gkB;
      return teamMembers[a].length - teamMembers[b].length;
    });
    teamMembers[candidates[0]].push(gk);
  }

  // Sort non-GKs by rating descending if ratings exist (randomized order preserves variety on ties)
  const orderedRest = hasRatings
    ? [...nonGks].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    : nonGks;

  for (const p of orderedRest) {
    const candidates = Array.from({ length: k }, (_, i) => i).filter(
      (i) => teamMembers[i].length < maxCaps[i]
    );
    if (candidates.length === 0) break;

    if (hasRatings) {
      candidates.sort((a, b) => {
        const sumA = teamMembers[a].reduce((s, m) => s + (m.rating ?? 0), 0);
        const sumB = teamMembers[b].reduce((s, m) => s + (m.rating ?? 0), 0);
        if (sumA !== sumB) return sumA - sumB;
        return teamMembers[a].length - teamMembers[b].length;
      });
    } else {
      candidates.sort((a, b) => teamMembers[a].length - teamMembers[b].length);
    }

    teamMembers[candidates[0]].push(p);
  }

  const teams: TeamGroupV2[] = teamMembers.map((members, idx) => ({
    index: idx,
    name: names[idx],
    members,
    stats: computeTeamStats(members),
  }));

  const gkTotal = players.filter((p) => p.position === 'GK').length;
  const gkShortageTeams =
    gkTotal > 0 ? teams.filter((t) => t.stats.gkCount === 0).map((t) => t.name) : [];

  return {
    ok: true,
    teamCount: k,
    totalPlayers: players.length,
    balancedByRating: hasRatings,
    teams,
    gkShortageTeams,
    warning:
      gkShortageTeams.length > 0
        ? `GK唔夠平均分配，${gkShortageTeams.join('、')}暫時無GK。`
        : undefined,
  };
}

export function swapPlayersInResult(
  res: TeamBalanceV2Result,
  playerIdA: string,
  playerIdB: string
): TeamBalanceV2Result {
  const clonedTeams = res.teams.map((t) => ({ ...t, members: [...t.members] }));
  let locA: { ti: number; mi: number } | null = null;
  let locB: { ti: number; mi: number } | null = null;

  clonedTeams.forEach((t, ti) => {
    t.members.forEach((m, mi) => {
      if (m.id === playerIdA) locA = { ti, mi };
      if (m.id === playerIdB) locB = { ti, mi };
    });
  });

  if (!locA || !locB || locA.ti === locB.ti) return res;

  const tmp = clonedTeams[locA.ti].members[locA.mi];
  clonedTeams[locA.ti].members[locA.mi] = clonedTeams[locB.ti].members[locB.mi];
  clonedTeams[locB.ti].members[locB.mi] = tmp;

  const updatedTeams = clonedTeams.map((t) => ({ ...t, stats: computeTeamStats(t.members) }));
  return { ...res, teams: updatedTeams };
}

export function addPlayerToTeamInResult(
  res: TeamBalanceV2Result,
  player: ParsedPlayer,
  teamIndex: number
): TeamBalanceV2Result {
  if (teamIndex < 0 || teamIndex >= res.teams.length) return res;
  const updatedTeams = res.teams.map((t, ti) => {
    if (ti !== teamIndex) return t;
    const members = [...t.members, player];
    return { ...t, members, stats: computeTeamStats(members) };
  });
  return {
    ...res,
    totalPlayers: res.totalPlayers + 1,
    teams: updatedTeams,
  };
}

export function buildTeamCopyTextV2(
  res: TeamBalanceV2Result,
  opts?: {
    title?: string;
    subs?: ParsedPlayer[];
    absent?: ParsedPlayer[];
    includeMeta?: boolean;
  }
): string {
  const showMeta = opts?.includeMeta !== false;
  const heading = opts?.title?.trim() || '今晚分隊';
  const lines = [`*${heading}*`];
  for (const t of res.teams) {
    const names = t.members
      .map((m) => `${m.name}${showMeta && m.late ? '(遲到)' : ''}`)
      .join('、');
    const extras: string[] = [];
    if (showMeta) {
      if (t.stats.ratedCount > 0) extras.push(`總評${t.stats.totalRating}`);
      if (t.stats.gkCount > 0) extras.push(`GK×${t.stats.gkCount}`);
    }
    const extraStr = extras.length > 0 ? `｜${extras.join(' ')}` : '';
    lines.push(`${t.name}(${t.stats.count}人${extraStr})：${names || '未有隊員'}`);
  }
  if (showMeta && opts?.subs && opts.subs.length > 0) {
    lines.push(`後備：${opts.subs.map((p) => p.name).join('、')}`);
  }
  if (showMeta && opts?.absent && opts.absent.length > 0) {
    lines.push(`請假：${opts.absent.map((p) => p.name).join('、')}`);
  }
  return lines.join('\n');
}

export function buildTeamShareTextV2(copyText: string): string {
  return buildResultShareText({
    icon: '🎲',
    title: '波友隨機分隊',
    resultText: copyText,
    cta: '下次分隊用呢個：',
    slug: 'team-balancer',
    url: '/tools/team-balancer/',
  });
}
