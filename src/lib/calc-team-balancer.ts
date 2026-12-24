export interface TeamGroup {
  name: string;
  members: string[];
}

export interface TeamBalanceResult {
  totalPlayers: number;
  teamCount: number;
  teams: TeamGroup[];
}

const TEAM_LABELS = ['A 隊', 'B 隊', 'C 隊', 'D 隊'];

export function parsePlayerList(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\r\n,，、]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * 將名單隨機洗牌並平均分配到 2–4 隊，確保各隊人數最多相差 1 人。
 * rng 參數方便單元測試注入固定亂數序列。
 */
export function balanceTeams(
  players: string[],
  teamCount: number,
  rng: () => number = Math.random
): TeamBalanceResult {
  const safePlayers = players.map((p) => p.trim()).filter((p) => p.length > 0);
  const safeTeamCount = Math.min(4, Math.max(2, Math.floor(Number.isFinite(teamCount) ? teamCount : 2)));

  const shuffled = [...safePlayers];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const teams: TeamGroup[] = Array.from({ length: safeTeamCount }, (_, idx) => ({
    name: TEAM_LABELS[idx] || `第 ${idx + 1} 隊`,
    members: [],
  }));

  shuffled.forEach((player, index) => {
    teams[index % safeTeamCount].members.push(player);
  });

  return {
    totalPlayers: safePlayers.length,
    teamCount: safeTeamCount,
    teams,
  };
}

export function buildTeamSummary(result: TeamBalanceResult): string {
  const lines = [`【隨機分隊名單（共 ${result.totalPlayers} 人）】`];
  result.teams.forEach((team) => {
    const memberText = team.members.length > 0 ? team.members.join('、') : '（未有隊員）';
    lines.push(`${team.name}（${team.members.length} 人）：${memberText}`);
  });
  return lines.join('\n');
}
