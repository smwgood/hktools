import { describe, expect, it } from 'vitest';
import {
  addPlayerToTeamInResult,
  balanceTeamsV2,
  buildTeamCopyTextV2,
  buildTeamShareTextV2,
  dedupeActiveRoster,
  parseRoster,
  swapPlayersInResult,
} from './calc-team-balancer-v2';

function seededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('calc-team-balancer-v2', () => {
  it('1. 9 into 2 teams => 5/4; 30 into 4 teams => 8/8/7/7', () => {
    const p9 = parseRoster(Array.from({ length: 9 }, (_, i) => `P${i + 1}`).join('\n')).active;
    const r9 = balanceTeamsV2(p9, 2, { rng: seededRng(1) });
    expect(r9.ok).toBe(true);
    expect(r9.teams.map((t) => t.stats.count).sort((a, b) => b - a)).toEqual([5, 4]);

    const p30 = parseRoster(Array.from({ length: 30 }, (_, i) => `P${i + 1}`).join('\n')).active;
    const r30 = balanceTeamsV2(p30, 4, { rng: seededRng(2) });
    expect(r30.ok).toBe(true);
    expect(r30.teams.map((t) => t.stats.count).sort((a, b) => b - a)).toEqual([8, 8, 7, 7]);
  });

  it('2. 4 GKs into 4 teams => every team gets exactly 1 GK', () => {
    const raw = [
      'A1*4 GK',
      'A2*4 GK',
      'A3*3 GK',
      'A4*2 GK',
      'B1*3',
      'B2*3',
      'B3*2',
      'B4*5',
    ].join('\n');
    const parsed = parseRoster(raw);
    const res = balanceTeamsV2(parsed.active, 4, { rng: seededRng(3) });
    expect(res.ok).toBe(true);
    expect(res.gkShortageTeams).toEqual([]);
    for (const t of res.teams) {
      expect(t.stats.gkCount).toBe(1);
    }
  });

  it('3. rating balance keeps team total ratings close and sizes within 1', () => {
    const raw = ['P1*5', 'P2*5', 'P3*4', 'P4*4', 'P5*2', 'P6*2', 'P7*1', 'P8*1', 'P9*3'].join('\n');
    const res = balanceTeamsV2(parseRoster(raw).active, 2, { rng: seededRng(5) });
    expect(res.ok).toBe(true);
    expect(res.balancedByRating).toBe(true);
    const diff = Math.abs(res.teams[0].stats.totalRating - res.teams[1].stats.totalRating);
    expect(diff).toBeLessThanOrEqual(3);
    expect(Math.abs(res.teams[0].stats.count - res.teams[1].stats.count)).toBeLessThanOrEqual(1);
  });

  it('4. cleans WhatsApp roster with numbering, ✅, 遲到, 後備, 請假', () => {
    const raw = `
1. 阿明
2) 阿強 ✅
- 小美
4. 大文（遲到）
後備：阿華
請假：阿欣
    `;
    const p = parseRoster(raw);
    expect(p.active.map((x) => x.name)).toEqual(['阿明', '阿強', '小美', '大文']);
    expect(p.active.find((x) => x.name === '大文')?.late).toBe(true);
    expect(p.subs.map((x) => x.name)).toEqual(['阿華']);
    expect(p.absent.map((x) => x.name)).toEqual(['阿欣']);
    expect(p.errors).toEqual([]);
  });

  it('5. detects case-insensitive duplicates and dedupes on request', () => {
    const raw = 'Jason\njason\n阿明\n阿強';
    const parsed = parseRoster(raw);
    expect(parsed.duplicates).toEqual(['jason']);
    const deduped = dedupeActiveRoster(raw);
    expect(parseRoster(deduped).active.map((x) => x.name)).toEqual(['Jason', '阿明', '阿強']);
  });

  it('6. rejects invalid ratings and prevents empty teams (3 players into 4 teams)', () => {
    const bad = parseRoster('阿明*9');
    expect(bad.errors.length).toBe(1);
    expect(bad.errors[0].message).toContain('第1行');

    const tooFew = balanceTeamsV2(parseRoster('A\nB\nC').active, 4);
    expect(tooFew.ok).toBe(false);
    expect(tooFew.error).toContain('唔夠分成4隊');
  });

  it('7. supports locking, swapping, and adding subs/latecomers cleanly', () => {
    const players = parseRoster('A*5 GK\nB*3\nC*4\nD*2').active;
    const lockedMap = { [players[0].id]: 1 };
    const res = balanceTeamsV2(players, 2, { lockedTeamById: lockedMap, rng: seededRng(11) });
    expect(res.teams[1].members.some((m) => m.id === players[0].id)).toBe(true);

    const p0 = res.teams[0].members[0];
    const p1 = res.teams[1].members[0];
    const swapped = swapPlayersInResult(res, p0.id, p1.id);
    expect(swapped.teams[0].members.some((m) => m.id === p1.id)).toBe(true);
    expect(swapped.teams[1].members.some((m) => m.id === p0.id)).toBe(true);

    const sub = parseRoster('阿華').active[0];
    const added = addPlayerToTeamInResult(swapped, sub, 0);
    expect(added.totalPlayers).toBe(5);
    expect(added.teams[0].members.some((m) => m.name === '阿華')).toBe(true);
  });

  it('8. copy text is clean without URLs; share text embeds single UTM URL with no names', () => {
    const parsed = parseRoster('阿明\n阿強\n小美\n大文\n後備：阿華\n請假：阿欣');
    const res = balanceTeamsV2(parsed.active, 2, { rng: seededRng(4) });
    const copy = buildTeamCopyTextV2(res, { subs: parsed.subs, absent: parsed.absent });
    expect(copy).toContain('*今晚分隊*');
    expect(copy).toContain('後備：阿華');
    expect(copy).toContain('請假：阿欣');
    expect(copy).not.toContain('http');
    expect(copy).not.toContain('852kit');

    const share = buildTeamShareTextV2(copy);
    const url = 'https://www.852kit.com/tools/team-balancer/?utm_source=share&utm_medium=referral&utm_campaign=team-balancer';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    const parsedUrl = new URL(url);
    expect([...parsedUrl.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);
  });

  it('9. ignores pure divider lines while preserving hyphenated names like Mary-Jane', () => {
    const raw = [
      '------',
      '阿明',
      '=====',
      'Mary-Jane',
      '*****',
      '____',
      '———',
      '阿強',
      '-----',
    ].join('\n');
    const p = parseRoster(raw);
    expect(p.active.map((x) => x.name)).toEqual(['阿明', 'Mary-Jane', '阿強']);
    expect(p.summary.ignoredCount).toBe(6);
    expect(p.errors).toEqual([]);
  });

  it('10. simple copy mode omits ratings, GK, subs, and absent metadata', () => {
    const parsed = parseRoster('阿明*5 GK\n阿強*4\n小美*3\n大文*2\n後備：阿華\n請假：阿欣');
    const res = balanceTeamsV2(parsed.active, 2, { rng: seededRng(4) });
    const simpleCopy = buildTeamCopyTextV2(res, {
      subs: parsed.subs,
      absent: parsed.absent,
      includeMeta: false,
    });
    expect(simpleCopy).toContain('*今晚分隊*');
    expect(simpleCopy).not.toContain('總評');
    expect(simpleCopy).not.toContain('GK');
    expect(simpleCopy).not.toContain('後備');
    expect(simpleCopy).not.toContain('請假');
  });
});
