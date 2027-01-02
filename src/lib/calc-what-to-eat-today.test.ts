import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEFAULT_EAT_OPTIONS,
  filterEatOptions,
  pickRandomEatOption,
  formatEatOptionMeta,
  buildEatShareText,
  type EatCategory,
} from './calc-what-to-eat-today';
import { TOOLS, getPublishedTools, SIGNATURE_TOOL_IDS } from '../data/tools';
import { getTagPages } from './taxonomy';

describe('what-to-eat-today calculation & rules', () => {
  it('contains exact category counts: rice=9, noodles=11, cct=8, light=8 (total 36)', () => {
    expect(DEFAULT_EAT_OPTIONS.length).toBe(36);
    expect(DEFAULT_EAT_OPTIONS.filter((x) => x.category === 'rice').length).toBe(9);
    expect(DEFAULT_EAT_OPTIONS.filter((x) => x.category === 'noodles').length).toBe(11);
    expect(DEFAULT_EAT_OPTIONS.filter((x) => x.category === 'cct').length).toBe(8);
    expect(DEFAULT_EAT_OPTIONS.filter((x) => x.category === 'light').length).toBe(8);
  });

  it('every filtered result belongs to the selected category / budget / lightness', () => {
    for (const cat of ['rice', 'noodles', 'cct', 'light'] as EatCategory[]) {
      const pool = filterEatOptions({ filter: cat, budget: 'all', excludedCategories: [] });
      expect(pool.length).toBeGreaterThan(0);
      expect(pool.every((item) => item.category === cat)).toBe(true);
    }

    const lightPool = filterEatOptions({ filter: 'not-too-full', budget: 'all', excludedCategories: [] });
    expect(lightPool.length).toBeGreaterThan(0);
    expect(lightPool.every((item) => item.filling === 'light')).toBe(true);

    const cheapPool = filterEatOptions({ filter: 'all', budget: 'cheap', excludedCategories: [] });
    expect(cheapPool.length).toBeGreaterThan(0);
    expect(cheapPool.every((item) => item.budget === 'cheap')).toBe(true);

    const treatPool = filterEatOptions({ filter: 'all', budget: 'treat', excludedCategories: [] });
    expect(treatPool.length).toBeGreaterThan(0);
    expect(treatPool.every((item) => item.budget === 'treat')).toBe(true);
  });

  it('re-picking never immediately repeats the previous choice when pool has >=2 options', () => {
    const pool = filterEatOptions({ filter: 'rice', budget: 'all', excludedCategories: [] });
    const first = pickRandomEatOption(pool, null, null, () => 0);
    expect(first).not.toBeNull();
    // Always returns 0 index from filtered candidates, so it must differ from first.id
    const second = pickRandomEatOption(pool, first!.id, null, () => 0);
    expect(second).not.toBeNull();
    expect(second!.id).not.toBe(first!.id);
  });

  it('excluding a category removes all options of that category from results', () => {
    const pool = filterEatOptions({
      filter: 'all',
      budget: 'all',
      excludedCategories: ['rice', 'cct'],
    });
    expect(pool.length).toBe(11 + 8);
    expect(pool.some((item) => item.category === 'rice')).toBe(false);
    expect(pool.some((item) => item.category === 'cct')).toBe(false);
  });

  it('excluding yesterday choice skips it when other options exist', () => {
    const pool = filterEatOptions({ filter: 'light', budget: 'all', excludedCategories: [] });
    const picked = pickRandomEatOption(pool, null, '沙律', () => 0);
    expect(picked).not.toBeNull();
    expect(picked!.name).not.toBe('沙律');
  });

  it('formats option metadata without hardcoded prices', () => {
    const meta = formatEatOptionMeta(DEFAULT_EAT_OPTIONS[0]);
    expect(meta).toContain('飯類');
    expect(meta).toContain('平平哋');
    expect(meta).not.toMatch(/\$|\d+蚊|元/);
  });

  it('tool page has no external restaurant / delivery links or prices', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/what-to-eat-today.astro'), 'utf8');
    expect(page).not.toMatch(/openrice|foodpanda|deliveroo|keeta|ubereats/i);
    expect(page).not.toMatch(/https?:\/\/(?!www\.852kit\.com)/i);
  });

  it('published tool appears in published list and tags, and share text includes UTM without custom user text', () => {
    const tool = TOOLS.find((t) => t.id === 'what-to-eat-today');
    expect(tool).toBeTruthy();
    expect(tool!.visibility).toBe('published');
    expect(getPublishedTools().some((t) => t.id === 'what-to-eat-today')).toBe(true);
    expect(SIGNATURE_TOOL_IDS).not.toContain('what-to-eat-today');
    expect(getTagPages().some((t) => t.label === '今日食乜')).toBe(true);
    expect(getTagPages().some((t) => t.label === '午餐揀乜')).toBe(true);

    const builtInShare = buildEatShareText(DEFAULT_EAT_OPTIONS[0]);
    expect(builtInShare).toContain(DEFAULT_EAT_OPTIONS[0].name);
    expect(builtInShare).toContain('utm_source=share');
    expect(builtInShare).toContain('utm_campaign=what-to-eat-today');

    const customShare = buildEatShareText({
      id: 'custom-1',
      name: '私人神秘餐廳',
      category: 'rice',
      budget: 'mid',
      filling: 'full',
      isCustom: true,
    });
    expect(customShare).not.toContain('私人神秘餐廳');
    expect(customShare).toContain('utm_source=share');
  });
});
