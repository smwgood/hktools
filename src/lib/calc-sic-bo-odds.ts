import { buildShareUrl } from './share';

export const TOTAL_SIC_BO_COMBOS = 216;

export interface SicBoBetDef {
  id: string;
  label: string;
  wins: number;
  defaultPayout: number;
  note?: string;
}

export interface SicBoRowResult {
  id: string;
  label: string;
  wins: number;
  probPct: number;
  payout: number;
  breakEvenPayout: number;
  returnPct: number;
  diffPerDollar: number;
  note?: string;
}

export interface SingleDiePayouts {
  p1: number;
  p2: number;
  p3: number;
}

export interface SingleDieResult {
  w1: number;
  w2: number;
  w3: number;
  miss: number;
  p1: number;
  p2: number;
  p3: number;
  returnPct: number;
  diffPerDollar: number;
}

export const SIC_BO_STANDARD_BETS: SicBoBetDef[] = [
  { id: 'big-small', label: '大/細/單/雙', wins: 105, defaultPayout: 1, note: '圍骰6個組合兩邊都唔中' },
  { id: 'sum-4-17', label: '總點4或17', wins: 3, defaultPayout: 50 },
  { id: 'sum-5-16', label: '總點5或16', wins: 6, defaultPayout: 18, note: '有啲枱面賠30倍(買$100平均攞返約$86)' },
  { id: 'sum-6-15', label: '總點6或15', wins: 10, defaultPayout: 14, note: '有啲枱面賠18倍(買$100平均攞返約$88)' },
  { id: 'sum-7-14', label: '總點7或14', wins: 15, defaultPayout: 12 },
  { id: 'sum-8-13', label: '總點8或13', wins: 21, defaultPayout: 8 },
  { id: 'sum-9-12', label: '總點9或12', wins: 25, defaultPayout: 6 },
  { id: 'sum-10-11', label: '總點10或11', wins: 27, defaultPayout: 6 },
  { id: 'pair-combo', label: '長牌(兩粒唔同)', wins: 30, defaultPayout: 5 },
  { id: 'double', label: '短牌(指定對子)', wins: 16, defaultPayout: 8 },
  { id: 'any-triple', label: '全圍(任何圍骰)', wins: 6, defaultPayout: 24 },
  { id: 'specific-triple', label: '指定圍骰', wins: 1, defaultPayout: 150 },
];

export const DEFAULT_SINGLE_DIE: SingleDiePayouts = { p1: 1, p2: 2, p3: 3 };
export const SINGLE_DIE_COMBOS = { w1: 75, w2: 15, w3: 1, miss: 125 };

export function fmtPct(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? `${r}%` : `${r.toFixed(1)}%`;
}

export function fmtOdds(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? `${r}` : `${r.toFixed(1)}`;
}

export function fmtReturn100(returnPct: number): string {
  return `約$${Math.round(returnPct)}`;
}

export function calcStandardBet(bet: SicBoBetDef, payout: number): SicBoRowResult | null {
  if (!Number.isFinite(payout) || payout < 0) return null;
  const probPct = (bet.wins / TOTAL_SIC_BO_COMBOS) * 100;
  const breakEvenPayout = (TOTAL_SIC_BO_COMBOS - bet.wins) / bet.wins;
  const returnRate = (bet.wins * (payout + 1)) / TOTAL_SIC_BO_COMBOS;
  return {
    id: bet.id,
    label: bet.label,
    wins: bet.wins,
    probPct,
    payout,
    breakEvenPayout,
    returnPct: returnRate * 100,
    diffPerDollar: returnRate - 1,
    note: bet.note,
  };
}

export function calcSingleDie(payouts: SingleDiePayouts): SingleDieResult | null {
  const { p1, p2, p3 } = payouts;
  if (![p1, p2, p3].every((v) => Number.isFinite(v) && v >= 0)) return null;
  const { w1, w2, w3, miss } = SINGLE_DIE_COMBOS;
  const returnRate = (w1 * (p1 + 1) + w2 * (p2 + 1) + w3 * (p3 + 1)) / TOTAL_SIC_BO_COMBOS;
  return {
    w1,
    w2,
    w3,
    miss,
    p1,
    p2,
    p3,
    returnPct: returnRate * 100,
    diffPerDollar: returnRate - 1,
  };
}

export function buildSicBoPlainSteps(rows: SicBoRowResult[], singleDie: SingleDieResult): string {
  const bs = rows[0];
  const anyTrip = rows.find((r) => r.id === 'any-triple')!;
  const specTrip = rows.find((r) => r.id === 'specific-triple')!;
  return [
    '3粒骰每粒6面，總共216個等機會組合(6×6×6=216)。',
    `大/細/單/雙各有${bs.wins}個中獎組合(圍骰6個兩邊都唔中)，中獎機會係${fmtPct(bs.probPct)}，枱面賠${fmtOdds(bs.payout)}倍，買$100平均攞返${fmtReturn100(bs.returnPct)}。`,
    `三軍出1粒${singleDie.w1}個、出2粒${singleDie.w2}個、出3粒${singleDie.w3}個、唔出${singleDie.miss}個，按${fmtOdds(singleDie.p1)}/${fmtOdds(singleDie.p2)}/${fmtOdds(singleDie.p3)}倍計，買$100平均攞返${fmtReturn100(singleDie.returnPct)}。`,
    `全圍有${anyTrip.wins}個組合，買$100平均攞返${fmtReturn100(anyTrip.returnPct)}；指定圍骰只有${specTrip.wins}個組合，買$100平均攞返${fmtReturn100(specTrip.returnPct)}。`,
  ].join('\n\n');
}

export function buildSicBoMathSteps(rows: SicBoRowResult[], singleDie: SingleDieResult): string {
  const bs = rows[0];
  const lines = [
    '已知條件：',
    '• 3粒六面骰總組合=6×6×6=216',
    '• 大/細/單/雙各105個中獎組合，圍骰6個兩邊都唔中',
    '• 三軍組合：出1粒75、出2粒15、出3粒1、唔出125(75+15+1+125=216)',
    '',
    '公式：',
    '• 中獎機會=中獎組合÷216×100%',
    '• 跟機會應賠幾多倍=(216−中獎組合)÷中獎組合',
    '• 買$100平均攞返=中獎組合×(枱面賠幾多倍+1)÷216×100',
    '• 每買$100平均差額=買$100平均攞返−100',
    '',
    '代入與運算：',
    `• 大/細/單/雙：105÷216≈${fmtPct(bs.probPct)}；跟機會應賠=(216−105)÷105≈${fmtOdds(bs.breakEvenPayout)}倍；買$100平均攞返=105×(${fmtOdds(bs.payout)}+1)÷216×100≈${fmtReturn100(bs.returnPct)}`,
    `• 三軍：買$100平均攞返=(75×${fmtOdds(singleDie.p1 + 1)}+15×${fmtOdds(singleDie.p2 + 1)}+1×${fmtOdds(singleDie.p3 + 1)})÷216×100≈${fmtReturn100(singleDie.returnPct)}`,
  ];

  for (const r of rows.slice(1)) {
    lines.push(
      `• ${r.label}：${r.wins}÷216≈${fmtPct(r.probPct)}；跟機會應賠≈${fmtOdds(r.breakEvenPayout)}倍；買$100平均攞返=${r.wins}×(${fmtOdds(r.payout)}+1)÷216×100≈${fmtReturn100(r.returnPct)}`
    );
  }

  lines.push('');
  lines.push('結果：');
  lines.push('已逐格列出中獎機會、枱面賠幾多倍、跟機會應賠幾多倍同買$100平均攞返(各場地賠率以枱面紙為準)。');
  return lines.join('\n');
}

export function buildSicBoShareText(rows: SicBoRowResult[], singleDie: SingleDieResult): string {
  const bs = rows[0];
  const anyTrip = rows.find((r) => r.id === 'any-triple')!;
  const specTrip = rows.find((r) => r.id === 'specific-triple')!;
  const url = buildShareUrl('/tools/sic-bo-odds/', 'sic-bo-odds');
  return [
    '大細圍骰機會點計(客觀對比)',
    `大/細/單/雙：105/216(${fmtPct(bs.probPct)})｜枱面賠${fmtOdds(bs.payout)}倍｜買$100平均攞返${fmtReturn100(bs.returnPct)}`,
    `三軍：賠${fmtOdds(singleDie.p1)}/${fmtOdds(singleDie.p2)}/${fmtOdds(singleDie.p3)}倍｜買$100平均攞返${fmtReturn100(singleDie.returnPct)}`,
    `全圍：6/216｜枱面賠${fmtOdds(anyTrip.payout)}倍｜買$100平均攞返${fmtReturn100(anyTrip.returnPct)}`,
    `指定圍骰：1/216｜枱面賠${fmtOdds(specTrip.payout)}倍｜買$100平均攞返${fmtReturn100(specTrip.returnPct)}`,
    url,
  ].join('\n');
}
