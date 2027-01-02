import { buildShareUrl } from './share';

export type GhostLegMode = 'solo' | 'multi' | 'team';
export type LineTool = 'horizontal' | 'diagonal';
export type DiagonalDir = 'down-right' | 'down-left';

export interface GhostEdge {
  kind: 'h' | 'd';
  col: number; // connects lane `col` and `col + 1`
  row: number; // 0..GRID_ROWS-1
  dir?: DiagonalDir;
  userAdded?: boolean;
}

export interface GhostPoint {
  col: number;
  row: number;
  pos: 'top' | 'mid' | 'bottom';
}

export interface GhostTrace {
  startCol: number;
  endCol: number;
  points: GhostPoint[];
  color: string;
}

export interface SoloTemplate {
  id: string;
  label: string;
  options: string[];
}

export const GRID_ROWS = 10;

export const SOLO_TEMPLATES: SoloTemplate[] = [
  { id: 'go', label: '去定唔去', options: ['去', '唔去'] },
  { id: 'buy', label: '買定唔買', options: ['買', '唔買'] },
  { id: 'eat', label: '食乜好', options: ['茶餐廳', '兩餸飯', '米線', '車仔麵'] },
  { id: 'first', label: '做邊樣先', options: ['做最急嗰樣', '做最快嗰樣', '休5分鐘再做'] },
  { id: 'sport', label: '做運動定休息', options: ['做運動', '休息'] },
];

export const TRACE_COLORS: string[] = [
  '#0EA5E9',
  '#e11d48',
  '#16a34a',
  '#f59e0b',
  '#7c3aed',
  '#0d9488',
  '#ea580c',
  '#4f46e5',
  '#db2777',
  '#65a30d',
];

export function sameEdgeCell(a: GhostEdge, col: number, row: number): boolean {
  return a.col === col && a.row === row;
}

export function findEdgeAt(edges: GhostEdge[], col: number, row: number): GhostEdge | undefined {
  return edges.find((e) => e.col === col && e.row === row);
}

export function validateNewEdge(
  edges: GhostEdge[],
  lanes: number,
  candidate: GhostEdge,
  rows: number = GRID_ROWS
): { ok: true } | { ok: false; reason: string } {
  if (candidate.col < 0 || candidate.col >= lanes - 1) {
    return { ok: false, reason: '線只可以連相鄰兩條直線。' };
  }
  if (candidate.row < 0 || candidate.row >= rows) {
    return { ok: false, reason: '請喺格線入面加線。' };
  }

  const same = findEdgeAt(edges, candidate.col, candidate.row);
  if (same) {
    if (candidate.kind === 'd' && same.kind === 'd' && same.dir !== candidate.dir) {
      return { ok: false, reason: '斜線唔可以交叉，請揀另一格。' };
    }
    return { ok: false, reason: '呢格已經有線，端點唔可以重疊。' };
  }

  // Same-row adjacent conflict (prevents endpoints touching at (col, row) or (col+1, row))
  const left = findEdgeAt(edges, candidate.col - 1, candidate.row);
  const right = findEdgeAt(edges, candidate.col + 1, candidate.row);
  if (left || right) {
    return { ok: false, reason: '同一高度隔籬已經有線，唔可以兩格連住。' };
  }

  return { ok: true };
}

/**
 * Guaranteed bijective trace across horizontal & band-local diagonal rungs.
 * Each row band contains at most one edge touching any lane, so tracing
 * downward is a pure composition of disjoint transpositions (zero duplicates, zero loops).
 */
export function traceGhostLeg(
  lanes: number,
  edges: GhostEdge[],
  startCol: number,
  rows: number = GRID_ROWS
): Omit<GhostTrace, 'color'> {
  let col = Math.max(0, Math.min(lanes - 1, startCol));
  const points: GhostPoint[] = [{ col, row: -1, pos: 'top' }];

  for (let r = 0; r < rows; r++) {
    const edge = edges.find((e) => e.row === r && (e.col === col || e.col === col - 1));
    if (!edge) continue;

    if (edge.kind === 'h') {
      points.push({ col, row: r, pos: 'mid' });
      col = edge.col === col ? col + 1 : col - 1;
      points.push({ col, row: r, pos: 'mid' });
    } else {
      const goingRight = edge.col === col;
      const enterPos: GhostPoint['pos'] =
        edge.dir === 'down-right'
          ? goingRight ? 'top' : 'bottom'
          : goingRight ? 'bottom' : 'top';
      const exitPos: GhostPoint['pos'] = enterPos === 'top' ? 'bottom' : 'top';

      points.push({ col, row: r, pos: enterPos });
      col = goingRight ? col + 1 : col - 1;
      points.push({ col, row: r, pos: exitPos });
    }
  }

  points.push({ col, row: rows, pos: 'bottom' });
  return { startCol, endCol: col, points };
}

export function traceAllLanes(
  lanes: number,
  edges: GhostEdge[],
  rows: number = GRID_ROWS
): GhostTrace[] {
  const out: GhostTrace[] = [];
  for (let c = 0; c < lanes; c++) {
    const t = traceGhostLeg(lanes, edges, c, rows);
    out.push({ ...t, color: TRACE_COLORS[c % TRACE_COLORS.length] });
  }
  return out;
}

export function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRandomEdges(
  lanes: number,
  rows: number = GRID_ROWS,
  includeDiagonals = false
): GhostEdge[] {
  const edges: GhostEdge[] = [];
  for (let r = 0; r < rows; r++) {
    const cols: number[] = [];
    for (let c = 0; c < lanes - 1; c++) cols.push(c);
    const shuffled = shuffleArray(cols);
    const maxInRow = Math.max(1, Math.floor((lanes - 1) / 2));
    let added = 0;
    for (const c of shuffled) {
      if (added >= maxInRow) break;
      if (secureRandomInt(100) < 35 && added >= 1) continue;
      const isDiag = includeDiagonals && secureRandomInt(100) < 30;
      const candidate: GhostEdge = isDiag
        ? {
            kind: 'd',
            col: c,
            row: r,
            dir: secureRandomInt(2) === 0 ? 'down-right' : 'down-left',
            userAdded: false,
          }
        : { kind: 'h', col: c, row: r, userAdded: false };
      if (validateNewEdge(edges, lanes, candidate, rows).ok) {
        edges.push(candidate);
        added++;
      }
    }
  }
  // Ensure every adjacent gap has at least one edge when possible
  if (edges.length < Math.max(1, lanes - 1)) {
    for (let c = 0; c < lanes - 1; c++) {
      if (edges.some((e) => e.col === c)) continue;
      for (let r = 0; r < rows; r++) {
        const candidate: GhostEdge = { kind: 'h', col: c, row: r, userAdded: false };
        if (validateNewEdge(edges, lanes, candidate, rows).ok) {
          edges.push(candidate);
          break;
        }
      }
    }
  }
  return edges;
}

export function buildGhostLegShareText(
  mode: GhostLegMode,
  pairs: Array<{ label: string; result: string; revealed: boolean }>
): string {
  const modeLabel = mode === 'solo' ? '個人版' : mode === 'multi' ? '多人版' : '隊制版';
  const lines = [`畫鬼腳做決定(${modeLabel})`];
  pairs.forEach((p) => {
    lines.push(`${p.label} → ${p.revealed ? p.result : '未揭曉'}`);
  });
  lines.push(buildShareUrl('/tools/ghost-leg/', 'ghost-leg'));
  return lines.join('\n');
}
