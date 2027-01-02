import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEFAULT_SINGLE_DIE,
  SIC_BO_STANDARD_BETS,
  TOTAL_SIC_BO_COMBOS,
  buildSicBoShareText,
  calcSingleDie,
  calcStandardBet,
  fmtOdds,
  fmtPct,
  fmtReturn100,
} from './calc-sic-bo-odds';
import { TOOLS, getPublishedTools, SIGNATURE_TOOL_IDS } from '../data/tools';
import { getTagPages } from './taxonomy';

describe('sic-bo-odds calculations & content boundaries', () => {
  it('computes accurate default probabilities, break-even odds, and long-term return percentages', () => {
    expect(TOTAL_SIC_BO_COMBOS).toBe(216);
    const byId = Object.fromEntries(
      SIC_BO_STANDARD_BETS.map((b) => [b.id, calcStandardBet(b, b.defaultPayout)!])
    );

    expect(fmtPct(byId['big-small'].probPct)).toBe('48.6%');
    expect(fmtOdds(byId['big-small'].breakEvenPayout)).toBe('1.1'); // 111/105 = 1.057 -> 1.1
    expect(fmtPct(byId['big-small'].returnPct)).toBe('97.2%');
    expect(fmtReturn100(byId['big-small'].returnPct)).toBe('約$97');
    expect(fmtReturn100(byId['sum-5-16'].returnPct)).toBe('約$53');
    expect(fmtReturn100(byId['specific-triple'].returnPct)).toBe('約$70');

    expect(fmtPct(byId['sum-4-17'].returnPct)).toBe('70.8%');
    expect(fmtPct(byId['sum-5-16'].returnPct)).toBe('52.8%');
    expect(fmtPct(byId['sum-6-15'].returnPct)).toBe('69.4%');
    expect(fmtPct(byId['sum-7-14'].returnPct)).toBe('90.3%');
    expect(fmtPct(byId['sum-8-13'].returnPct)).toBe('87.5%');
    expect(fmtPct(byId['sum-9-12'].returnPct)).toBe('81%');
    expect(fmtPct(byId['sum-10-11'].returnPct)).toBe('87.5%');
    expect(fmtPct(byId['pair-combo'].returnPct)).toBe('83.3%');
    expect(fmtPct(byId['double'].returnPct)).toBe('66.7%');
    expect(fmtPct(byId['any-triple'].returnPct)).toBe('69.4%');
    expect(fmtPct(byId['specific-triple'].returnPct)).toBe('69.9%');

    const sd = calcSingleDie(DEFAULT_SINGLE_DIE)!;
    expect(sd.w1 + sd.w2 + sd.w3 + sd.miss).toBe(216);
    expect(fmtPct(sd.returnPct)).toBe('92.1%');
  });

  it('recalculates return when user edits payout (e.g. sum 5/16 -> 30, sum 6/15 -> 18) and rejects invalid payouts', () => {
    const s5 = SIC_BO_STANDARD_BETS.find((b) => b.id === 'sum-5-16')!;
    expect(fmtPct(calcStandardBet(s5, 30)!.returnPct)).toBe('86.1%');
    const s6 = SIC_BO_STANDARD_BETS.find((b) => b.id === 'sum-6-15')!;
    expect(fmtPct(calcStandardBet(s6, 18)!.returnPct)).toBe('88%');
    expect(calcStandardBet(s5, -1)).toBeNull();
    expect(calcStandardBet(s5, Number.NaN)).toBeNull();
    expect(calcSingleDie({ p1: -1, p2: 2, p3: 3 })).toBeNull();
  });

  it('uses plain HK column headers, zero old academic labels, zero forbidden words, and zero external game links', () => {
    const tool = TOOLS.find((t) => t.id === 'sic-bo-odds')!;
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/sic-bo-odds.astro'), 'utf8');
    const rows = SIC_BO_STANDARD_BETS.map((b) => calcStandardBet(b, b.defaultPayout)!);
    const share = buildSicBoShareText(rows, calcSingleDie(DEFAULT_SINGLE_DIE)!);
    const combined = [tool.title, tool.shortDesc, page, share].join('\n');

    // New plain headers & guide line
    expect(tool.shortDesc).toBe('大細單雙圍骰枱面倍數，同中獎機會逐格對比俾你睇清楚');
    expect(page).toContain('<th>中獎機會</th>');
    expect(page).toContain('<th>枱面賠幾多倍</th>');
    expect(page).toContain('<th>跟機會應賠幾多倍</th>');
    expect(page).toContain('<th>買$100平均攞返</th>');
    expect(page).toContain('點睇呢個表？例如買大細，枱面賠1倍，但跟機會計應該賠約1.1倍；買$100，長期平均攞返約$97，即平均輸約$3。');

    // Old academic labels and slash-style 總點 labels must be gone
    const labelsText = SIC_BO_STANDARD_BETS.map((b) => b.label).join(' ');
    expect(labelsText).not.toMatch(/總點\d+\/\d+/);
    expect(combined).not.toMatch(/總點\d+\/\d+/);
    expect(combined).not.toMatch(/紙面賠率|機會對應|長期平均回報|真實機會/);
    // Forbidden terms must remain zero
    expect(combined).not.toMatch(/公平|唔公平|賭場|抵買|最伏|輸得最甘/);
    expect(page).not.toMatch(/https?:\/\/(?!www\.852kit\.com)/i);
  });

  it('is published and appears in published lists and tag pages', () => {
    const tool = TOOLS.find((t) => t.id === 'sic-bo-odds');
    expect(tool).toBeTruthy();
    expect(tool!.visibility).toBe('published');
    expect(tool!.toolKind).toBe('calculation');
    expect(tool!.foldKind).toBe('dual');
    expect(getPublishedTools().some((t) => t.id === 'sic-bo-odds')).toBe(true);
    expect(SIGNATURE_TOOL_IDS).not.toContain('sic-bo-odds');
    expect(getTagPages().some((t) => t.label === '大細機會')).toBe(true);
    expect(getTagPages().some((t) => t.label === '骰子遊戲')).toBe(true);
  });
});
