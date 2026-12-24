import { describe, it, expect } from 'vitest';
import { parsePlayerList, balanceTeams, buildTeamSummary } from './calc-team-balancer';

describe('calcTeamBalancer', () => {
  it('支援換行、英文逗號、中文逗號分隔並去空白行', () => {
    const list = parsePlayerList('阿明\n\n阿強, 小美，\n 大文、阿樂  ');
    expect(list).toEqual(['阿明', '阿強', '小美', '大文', '阿樂']);
  });

  it('平均分隊，各隊人數差最多 1 人', () => {
    const players = ['1', '2', '3', '4', '5', '6', '7'];
    const res = balanceTeams(players, 3, () => 0.42);
    expect(res.totalPlayers).toBe(7);
    expect(res.teamCount).toBe(3);

    const sizes = res.teams.map((t) => t.members.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(7);

    // 確保所有人只出現一次
    const flattened = res.teams.flatMap((t) => t.members).sort();
    expect(flattened).toEqual([...players].sort());
  });

  it('空名單及異常隊數邊界處理', () => {
    const empty = balanceTeams([], 2);
    expect(empty.totalPlayers).toBe(0);
    expect(empty.teams).toHaveLength(2);
    expect(empty.teams[0].members).toEqual([]);

    const clamped = balanceTeams(['A', 'B', 'C', 'D'], 10);
    expect(clamped.teamCount).toBe(4);
    expect(clamped.teams).toHaveLength(4);
  });

  it('產生 WhatsApp 友好嘅分隊名單文字', () => {
    const res = balanceTeams(['阿明', '阿強', '小美', '大文'], 2, () => 0.1);
    const text = buildTeamSummary(res);
    expect(text).toContain('隨機分隊名單（共 4 人）');
    expect(text).toContain('A 隊（2 人）');
    expect(text).toContain('B 隊（2 人）');
  });
});
