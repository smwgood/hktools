import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  GRID_ROWS,
  SOLO_TEMPLATES,
  buildGhostLegShareText,
  generateRandomEdges,
  traceAllLanes,
  traceGhostLeg,
  validateNewEdge,
  type GhostEdge,
} from './calc-ghost-leg';
import { TOOLS, getPublishedTools, SIGNATURE_TOOL_IDS } from '../data/tools';
import { getTagPages } from './taxonomy';

describe('ghost-leg engine & isolation', () => {
  it('always produces unique bijective results (no duplicate destinations)', () => {
    for (const lanes of [2, 4, 8, 10]) {
      const edges = generateRandomEdges(lanes, GRID_ROWS, true);
      const traces = traceAllLanes(lanes, edges, GRID_ROWS);
      const endCols = traces.map((t) => t.endCol);
      expect(new Set(endCols).size).toBe(lanes);
      expect(endCols.sort((a, b) => a - b)).toEqual(Array.from({ length: lanes }, (_, i) => i));
    }
  });

  it('rejects adjacent same-height lines, overlapping endpoints, and crossing diagonals', () => {
    const edges: GhostEdge[] = [
      { kind: 'h', col: 1, row: 2, userAdded: true },
      { kind: 'd', col: 0, row: 4, dir: 'down-right', userAdded: true },
    ];
    expect(validateNewEdge(edges, 4, { kind: 'h', col: 0, row: 2 }).ok).toBe(false);
    expect(validateNewEdge(edges, 4, { kind: 'h', col: 2, row: 2 }).ok).toBe(false);
    expect(validateNewEdge(edges, 4, { kind: 'd', col: 1, row: 2, dir: 'down-right' }).ok).toBe(false);
    expect(validateNewEdge(edges, 4, { kind: 'd', col: 0, row: 4, dir: 'down-left' }).ok).toBe(false);
    expect(validateNewEdge(edges, 4, { kind: 'h', col: 2, row: 5 }).ok).toBe(true);
  });

  it('traces diagonal edges accurately and symmetrically', () => {
    const edges: GhostEdge[] = [
      { kind: 'd', col: 0, row: 1, dir: 'down-right', userAdded: true },
      { kind: 'd', col: 1, row: 3, dir: 'down-left', userAdded: true },
    ];
    expect(traceGhostLeg(3, edges, 0).endCol).toBe(2);
    expect(traceGhostLeg(3, edges, 1).endCol).toBe(0);
    expect(traceGhostLeg(3, edges, 2).endCol).toBe(1);
  });

  it('completes 2-option solo template cleanly', () => {
    expect(SOLO_TEMPLATES.map((t) => t.label)).toEqual([
      '去定唔去',
      '買定唔買',
      '食乜好',
      '做邊樣先',
      '做運動定休息',
    ]);
    const edges = generateRandomEdges(2, GRID_ROWS, false);
    const traces = traceAllLanes(2, edges, GRID_ROWS);
    expect(new Set(traces.map((t) => t.endCol)).size).toBe(2);
  });

  it('share text contains results and UTM link without restore codes', () => {
    const share = buildGhostLegShareText('multi', [
      { label: '阿明', result: '洗碗', revealed: true },
      { label: '阿珍', result: '唔使做', revealed: false },
    ]);
    expect(share).toContain('阿明 → 洗碗');
    expect(share).toContain('阿珍 → 未揭曉');
    expect(share).toContain('utm_source=share');
    expect(share).not.toMatch(/還原碼|code=|state=|layout=/i);
  });

  it('enforces lock, PNG export with QR, zero localStorage, zero URL names, and unlisted isolation', () => {
    const tool = TOOLS.find((t) => t.id === 'ghost-leg');
    expect(tool).toBeTruthy();
    expect(tool!.visibility).toBe('unlisted');
    expect(tool!.toolKind).toBe('random');
    expect(tool!.foldKind).toBe('how');
    expect(tool!.title).toBe('畫鬼腳做決定');
    expect(getPublishedTools().some((t) => t.id === 'ghost-leg')).toBe(false);
    expect(SIGNATURE_TOOL_IDS).not.toContain('ghost-leg');
    expect(getTagPages().some((t) => t.label === '畫鬼腳')).toBe(false);
    expect(getTagPages().some((t) => t.label === '做決定')).toBe(false);

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/ghost-leg.astro'), 'utf8');
    expect(page).toContain('小事用嚟做決定，大事唔好靠畫鬼腳。');
    expect(page).toContain('QRCode');
    expect(page).toContain('852kit.com');
    expect(page).toContain('if (locked)');
    expect(page).not.toContain('localStorage');
    expect(page).not.toContain('sessionStorage');
    expect(page).not.toContain('history.replaceState');
    expect(page).not.toContain('還原碼');
    expect(page).not.toContain('貼上匯入');
  });
});
