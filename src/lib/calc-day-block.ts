export type BlockCategory = 'work' | 'life' | 'rest' | 'commute';

export interface DayBlock {
  id: string;
  label: string;
  start: string;
  end: string;
  category: BlockCategory;
}

export interface ParsedDayBlock extends DayBlock {
  startMin: number;
  endMin: number;
  durationMin: number;
  hasOverlap: boolean;
}

export interface FreeSlot {
  start: string;
  end: string;
  durationMin: number;
}

export interface DayBlockAnalysis {
  blocks: ParsedDayBlock[];
  invalidIds: string[];
  overlapPairs: Array<[string, string]>;
  freeSlots: FreeSlot[];
  totalScheduledMin: number;
  totalFreeMin: number;
  byCategory: Record<BlockCategory, number>;
}

export const BLOCK_CATEGORY_META: Record<BlockCategory, { label: string; color: string }> = {
  work: { label: '工作', color: '#2563eb' },
  life: { label: '生活', color: '#16a34a' },
  rest: { label: '休息', color: '#9333ea' },
  commute: { label: '交通', color: '#ea580c' },
};

export const DEFAULT_DAY_BLOCKS: DayBlock[] = [
  { id: 'b1', label: '朝早通勤', start: '08:15', end: '09:00', category: 'commute' },
  { id: 'b2', label: '專注工作', start: '09:00', end: '12:30', category: 'work' },
  { id: 'b3', label: '午飯散步', start: '12:30', end: '13:30', category: 'life' },
  { id: 'b4', label: '開會與處理電郵', start: '14:00', end: '17:30', category: 'work' },
  { id: 'b5', label: '運動及放鬆', start: '19:00', end: '20:30', category: 'rest' },
];

function parseHHMM(str: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function fmtHHMM(totalMin: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMin)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function analyzeDayBlocks(rawBlocks: DayBlock[]): DayBlockAnalysis {
  const invalidIds: string[] = [];
  const validBlocks: ParsedDayBlock[] = [];

  for (const b of rawBlocks) {
    const s = parseHHMM(b.start);
    const e = parseHHMM(b.end);
    if (s === null || e === null || e <= s) {
      invalidIds.push(b.id);
      continue;
    }
    validBlocks.push({
      ...b,
      startMin: s,
      endMin: e,
      durationMin: e - s,
      hasOverlap: false,
    });
  }

  validBlocks.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const overlapPairs: Array<[string, string]> = [];
  for (let i = 0; i < validBlocks.length; i++) {
    for (let j = i + 1; j < validBlocks.length; j++) {
      if (validBlocks[j].startMin < validBlocks[i].endMin) {
        validBlocks[i].hasOverlap = true;
        validBlocks[j].hasOverlap = true;
        overlapPairs.push([validBlocks[i].id, validBlocks[j].id]);
      } else {
        break;
      }
    }
  }

  // Merge intervals for covered time and free slots between earliest and latest block
  const merged: Array<[number, number]> = [];
  for (const b of validBlocks) {
    if (merged.length === 0 || b.startMin > merged[merged.length - 1][1]) {
      merged.push([b.startMin, b.endMin]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], b.endMin);
    }
  }

  const freeSlots: FreeSlot[] = [];
  let totalScheduledMin = 0;
  let totalFreeMin = 0;

  for (let i = 0; i < merged.length; i++) {
    totalScheduledMin += merged[i][1] - merged[i][0];
    if (i > 0 && merged[i][0] > merged[i - 1][1]) {
      const gap = merged[i][0] - merged[i - 1][1];
      totalFreeMin += gap;
      freeSlots.push({
        start: fmtHHMM(merged[i - 1][1]),
        end: fmtHHMM(merged[i][0]),
        durationMin: gap,
      });
    }
  }

  const byCategory: Record<BlockCategory, number> = {
    work: 0,
    life: 0,
    rest: 0,
    commute: 0,
  };
  for (const b of validBlocks) {
    byCategory[b.category] += b.durationMin;
  }

  return {
    blocks: validBlocks,
    invalidIds,
    overlapPairs,
    freeSlots,
    totalScheduledMin,
    totalFreeMin,
    byCategory,
  };
}

export function buildDayBlockText(analysis: DayBlockAnalysis): string {
  if (analysis.blocks.length === 0) return '';
  const lines = ['【當日時間塊安排】'];
  for (const b of analysis.blocks) {
    const cat = BLOCK_CATEGORY_META[b.category].label;
    const warn = b.hasOverlap ? '[重疊]' : '';
    lines.push(`${b.start}-${b.end}｜[${cat}]${b.label || '未命名'}(${b.durationMin}分鐘)${warn}`);
  }
  if (analysis.freeSlots.length > 0) {
    lines.push('--- 空檔時段 ---');
    for (const f of analysis.freeSlots) {
      lines.push(`${f.start}-${f.end}｜空檔(${f.durationMin}分鐘)`);
    }
  }
  return lines.join('\n');
}
