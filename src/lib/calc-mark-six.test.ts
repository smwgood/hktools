import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ALL_BALLS,
  BIRTHDAY_BALLS,
  BLUE_BALLS,
  DEFAULT_FILTERS,
  GREEN_BALLS,
  RED_BALLS,
  buildBankerCopyText,
  buildMarkSixShareText,
  buildMultipleCopyText,
  buildSingleCopyText,
  calcBallStats,
  combinationsCount,
  expandBankerCombinations,
  generateBankerDrag,
  generateMultiplePool,
  generateSingleTickets,
  getBallColor,
  matchesFilters,
} from './calc-mark-six';

function seededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('calc-mark-six', () => {
  it('1. red, blue, green lists cover 1-49 uniquely with counts 17 / 16 / 16', () => {
    expect(RED_BALLS.length).toBe(17);
    expect(BLUE_BALLS.length).toBe(16);
    expect(GREEN_BALLS.length).toBe(16);
    const merged = [...RED_BALLS, ...BLUE_BALLS, ...GREEN_BALLS].sort((a, b) => a - b);
    expect(merged).toEqual(ALL_BALLS);
    expect(getBallColor(1)).toBe('red');
    expect(getBallColor(3)).toBe('blue');
    expect(getBallColor(5)).toBe('green');
    expect(getBallColor(49)).toBe('green');
  });

  it('2. single tickets contain 6 distinct sorted numbers in 1-49', () => {
    const res = generateSingleTickets({ count: 10, rng: seededRng(1) });
    expect(res.ok).toBe(true);
    expect(res.data?.length).toBe(10);
    for (const t of res.data!) {
      expect(t.numbers.length).toBe(6);
      expect(new Set(t.numbers).size).toBe(6);
      for (let i = 0; i < t.numbers.length; i += 1) {
        expect(t.numbers[i]).toBeGreaterThanOrEqual(1);
        expect(t.numbers[i]).toBeLessThanOrEqual(49);
        if (i > 0) expect(t.numbers[i]).toBeGreaterThan(t.numbers[i - 1]);
      }
    }
  });

  it('3. single ticket honors exact 2R 2B 2G color target', () => {
    const res = generateSingleTickets({
      count: 5,
      colorTarget: { red: 2, blue: 2, green: 2 },
      rng: seededRng(7),
    });
    expect(res.ok).toBe(true);
    for (const t of res.data!) {
      const s = calcBallStats(t.numbers);
      expect({ red: s.red, blue: s.blue, green: s.green }).toEqual({ red: 2, blue: 2, green: 2 });
    }
  });

  it('4. honors required, excluded, and birthday 1-31 pool', () => {
    const res = generateSingleTickets({
      count: 5,
      requiredNums: [1, 18],
      excludedNums: [31],
      basePool: BIRTHDAY_BALLS,
      rng: seededRng(9),
    });
    expect(res.ok).toBe(true);
    for (const t of res.data!) {
      expect(t.numbers).toContain(1);
      expect(t.numbers).toContain(18);
      expect(t.numbers).not.toContain(31);
      expect(t.numbers.every((n) => n <= 31)).toBe(true);
    }
  });

  it('5. applies odd/even, small/big, consecutive, sum, tail filters and fails fast on impossible conditions', () => {
    expect(
      matchesFilters([1, 2, 10, 20, 30, 40], { ...DEFAULT_FILTERS, consecutive: 'none' })
    ).toBe(false);
    expect(
      matchesFilters([1, 2, 10, 20, 30, 40], { ...DEFAULT_FILTERS, consecutive: 'maxOnePair' })
    ).toBe(true);
    expect(
      matchesFilters([1, 11, 21, 31, 41, 2], { ...DEFAULT_FILTERS, maxSameTail: 2 })
    ).toBe(false);

    const impossible = generateSingleTickets({
      count: 1,
      filters: { ...DEFAULT_FILTERS, sumMin: 280, sumMax: 290 },
      rng: seededRng(3),
    });
    expect(impossible.ok).toBe(false);
    expect(impossible.error).toContain('搵唔到');

    const badSum = generateSingleTickets({
      count: 1,
      filters: { ...DEFAULT_FILTERS, sumMin: 200, sumMax: 100 },
      rng: seededRng(3),
    });
    expect(badSum.ok).toBe(false);
  });

  it('6. calculates multiple bet counts for 7-12 numbers accurately', () => {
    expect(combinationsCount(7, 6)).toBe(7);
    expect(combinationsCount(8, 6)).toBe(28);
    expect(combinationsCount(9, 6)).toBe(84);
    expect(combinationsCount(10, 6)).toBe(210);
    expect(combinationsCount(11, 6)).toBe(462);
    expect(combinationsCount(12, 6)).toBe(924);
  });

  it('7. multiple mode honors required numbers and color target with no duplicates', () => {
    const res = generateMultiplePool({
      poolSize: 8,
      requiredNums: [1, 3],
      colorTarget: { red: 3, blue: 3, green: 2 },
      rng: seededRng(11),
    });
    expect(res.ok).toBe(true);
    expect(res.data!.numbers.length).toBe(8);
    expect(new Set(res.data!.numbers).size).toBe(8);
    expect(res.data!.numbers).toContain(1);
    expect(res.data!.numbers).toContain(3);
    expect(res.data!.totalBets).toBe(28);
    const s = calcBallStats(res.data!.numbers);
    expect({ red: s.red, blue: s.blue, green: s.green }).toEqual({ red: 3, blue: 3, green: 2 });
  });

  it('8 & 9. banker-drag validates banker/leg counts, rejects overlaps, and expands combos with all bankers', () => {
    expect(generateBankerDrag({ bankers: [], legCount: 6 }).ok).toBe(false);
    expect(generateBankerDrag({ bankers: [1, 2, 3, 4, 5, 6], legCount: 1 }).ok).toBe(false);
    expect(generateBankerDrag({ bankers: [1, 2], legCount: 3 }).ok).toBe(false);
    expect(generateBankerDrag({ bankers: [1, 2], legCount: 5, fixedLegs: [2] }).ok).toBe(false);

    const res = generateBankerDrag({
      bankers: [18, 35],
      legCount: 6,
      rng: seededRng(12),
    });
    expect(res.ok).toBe(true);
    expect(res.data!.totalBets).toBe(combinationsCount(6, 4)); // 15
    const combos = expandBankerCombinations(res.data!.bankers, res.data!.legs, 84);
    expect(combos.length).toBe(15);
    for (const c of combos) {
      expect(c).toContain(18);
      expect(c).toContain(35);
      expect(c.length).toBe(6);
    }
  });

  it('10. preserves locked tickets verbatim when re-rolling single tickets', () => {
    const locked = { id: 'keep-1', numbers: [1, 2, 3, 4, 5, 6], locked: true };
    const res = generateSingleTickets({
      count: 3,
      existing: [locked],
      rng: seededRng(99),
    });
    expect(res.ok).toBe(true);
    expect(res.data![0]).toEqual(locked);
    expect(res.data!.length).toBe(3);
  });

  it('11. copy text is clean without links; share text embeds single UTM URL with no numbers in URL', () => {
    const sCopy = buildSingleCopyText(
      [
        { id: '1', numbers: [3, 11, 18, 24, 35, 42], locked: false },
        { id: '2', numbers: [7, 14, 21, 29, 36, 49], locked: false },
      ],
      { red: 2, blue: 2, green: 2 }
    );
    expect(sCopy).toBe('第1注：03 11 18 24 35 42\n第2注：07 14 21 29 36 49\n顏色：2紅2藍2綠');
    expect(sCopy).not.toContain('http');
    expect(sCopy).not.toContain('852kit');

    const mCopy = buildMultipleCopyText([3, 11, 18, 24, 29, 35, 42], 7);
    expect(mCopy).toBe('複式號碼：03 11 18 24 29 35 42\n共7注');

    const bCopy = buildBankerCopyText([18, 35], [3, 11, 24, 29, 42, 49], 15);
    expect(bCopy).toBe('膽：18 35\n腳：03 11 24 29 42 49\n共15注');

    const share = buildMarkSixShareText(sCopy);
    const url = 'https://www.852kit.com/tools/mark-six-random/?utm_source=share&utm_medium=referral&utm_campaign=mark-six-random';
    expect(share).toContain(url);
    expect((share.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    const parsed = new URL(url);
    expect([...parsed.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);
  });

  it('13. page contains entertainment / 18+ notice and avoids misleading gambling claims', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/mark-six-random.astro'), 'utf8');
    expect(page).toContain('只供娛樂');
    expect(page).toContain('未滿18歲唔可以投注');
    expect(page).not.toContain('必中');
    expect(page).not.toContain('熱門號碼');
    expect(page).not.toContain('提高中獎率');
    const scriptPart = page.split('<script>')[1] ?? '';
    expect(scriptPart).not.toContain('localStorage');
    expect(scriptPart).not.toContain('Math.random');
    expect(scriptPart).toContain('function invalidateResults(');
    expect(scriptPart).toContain("invalidateResults(res.error || '生成失敗', true)");
    expect(scriptPart).toContain("['advOdd', 'advSmall', 'advConsec', 'advTail', 'advSumMin', 'advSumMax']");
  });

  it('14. homepage uses 2-row 4-col category grid and hides tag bar on mobile while preserving desktop', () => {
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(home).toContain('@media (max-width: 640px)');
    expect(home).toContain('grid-template-columns: repeat(4, minmax(0, 1fr))');
    expect(home).toContain('.tag-bar {\n      display: none;\n    }');
    expect(home).toContain('cat-label-mobile');
    expect(home).toContain('cat-label-desktop');
    expect(home).toContain('aria-selected="true"');
  });
});
