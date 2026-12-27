import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS } from '../data/tools';
import {
  CALC_STEPS_META,
  escapeHtml,
  buildMathCopyText,
  buildPlainCopyText,
} from './calc-steps-meta';

const FORBIDDEN_AUDIENCE_WORDS = ['教學', '家長', '老師', '學生', '功課', '溫習', '考試'];
const FORBIDDEN_SITE_TERMS = ['淘寶', '淘宝', '公斤', '內地', '計算機'];

describe('CALC_STEPS_META site-wide coverage & tone', () => {
  it('covers every single ready tool in TOOLS', () => {
    for (const tool of TOOLS) {
      if (!tool.ready) continue;
      expect(CALC_STEPS_META[tool.id], `Missing meta for ${tool.id}`).toBeDefined();
    }
  });

  it('contains zero forbidden audience/education words or forbidden site terms', () => {
    const allMetaText = Object.values(CALC_STEPS_META)
      .map((m) => [m.keyLine, m.plainStatic, m.mathStatic ?? '', m.faqQuestion, m.faqAnswer].join('\n'))
      .join('\n');

    for (const word of FORBIDDEN_AUDIENCE_WORDS) {
      expect(allMetaText, `Forbidden audience word "${word}" found`).not.toContain(word);
    }
    for (const term of FORBIDDEN_SITE_TERMS) {
      expect(allMetaText, `Forbidden term "${term}" found`).not.toContain(term);
    }
  });

  it('every dual formula tool includes formal math steps with required sequence', () => {
    const dualTools = Object.values(CALC_STEPS_META).filter((m) => m.kind === 'dual');
    expect(dualTools.length).toBeGreaterThanOrEqual(19);
    for (const m of dualTools) {
      expect(m.mathStatic, `${m.id} missing mathStatic`).toBeTruthy();
      expect(m.mathStatic, `${m.id} missing 已知條件`).toContain('已知條件');
      expect(m.mathStatic, `${m.id} missing 公式/規則`).toMatch(/公式|規則/);
      expect(m.mathStatic, `${m.id} missing 答案/結果`).toMatch(/答案|結果/);
    }
  });

  it('estimation tools are plain-only and non-calc tools are how-only', () => {
    expect(CALC_STEPS_META['cake-size'].kind).toBe('plain');
    expect(CALC_STEPS_META['hotpot-planner'].kind).toBe('plain');
    expect(CALC_STEPS_META['mens-size'].kind).toBe('plain');
    expect(CALC_STEPS_META['womens-size'].kind).toBe('plain');
    expect(CALC_STEPS_META['ring-size'].kind).toBe('plain');
    expect(CALC_STEPS_META['mark-six-random'].kind).toBe('how');
    expect(CALC_STEPS_META['decision-wheel'].kind).toBe('how');
    expect(CALC_STEPS_META['tau-ha-la'].kind).toBe('how');
  });
});

describe('CalcSteps.astro structure & helpers', () => {
  it('renders independent default-closed <details>, separate copy buttons, and zero innerHTML injection', () => {
    const comp = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(comp).toContain('點計出嚟？(貼地版)');
    expect(comp).toContain('數學版步驟');
    expect(comp).toContain('點運作');
    expect(comp).toContain('data-copy-role="plain"');
    expect(comp).toContain('data-copy-role="math"');
    // Both <details> must be default-closed & NOT mutually exclusive (no name="...")
    expect(comp).not.toContain(' open>');
    expect(comp).not.toContain('<details name=');
    // Uses textContent only, never innerHTML
    expect(comp).not.toContain('.innerHTML');
    for (const word of FORBIDDEN_AUDIENCE_WORDS) {
      expect(comp).not.toContain(word);
    }
  });

  it('escapeHtml escapes HTML/XSS characters properly', () => {
    expect(escapeHtml('<script>"x"&\'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;'
    );
  });

  it('copy format helpers separate plain vs math and return empty on error placeholder', () => {
    expect(buildMathCopyText('集運體積重', '已知條件：40x30x30')).toContain('數學版步驟');
    expect(buildPlainCopyText('集運體積重', '長闊高相乘')).toContain('貼地版');
    expect(buildMathCopyText('集運體積重', '—')).toBe('');
    expect(buildPlainCopyText('集運體積重', '')).toBe('');
  });

  it('includes result-card jump links with scroll-margin-top and opens only first fold', () => {
    const comp = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(comp).toContain('scroll-margin-top: 76px');
    expect(comp).toContain('睇點計出嚟 ↓');
    expect(comp).toContain('睇點估 ↓');
    expect(comp).toContain('睇點運作 ↓');
    expect(comp).toContain('[data-fold="plain"], [data-fold="how"]');
    expect(comp).toContain('firstFold.open = true');
    expect(comp).not.toContain('data-fold="math"]');
  });

  it('wires dynamic kitCalcSteps sync across all required tools and fixes non-calc descriptions', () => {
    const dynamicTools = [
      'volumetric-weight',
      'run-pace',
      'split-bill',
      'recipe-scaler',
      'baggage-check',
      'hotel-cost-calc',
      'discount-stack',
      'ac-btu',
      'moving-box-calc',
      'paint-tile',
      'power-estimator',
      'trip-budget',
      'room-split-calc',
      'fx-calc',
      'feet-inch-calc',
      'hotpot-planner',
      'lai-see-budget',
      'whatsapp-link',
      'team-balancer',
      'amount-in-words',
      'furniture-lift-check',
      'hk-food-calories',
      'home-maintenance',
      'unit-price',
      'area-converter',
    ];
    for (const id of dynamicTools) {
      const src = readFileSync(resolve(process.cwd(), `src/pages/tools/${id}.astro`), 'utf8');
      expect(src, `${id}.astro should call kitCalcSteps`).toContain('kitCalcSteps');
    }

    const tapSrc = readFileSync(resolve(process.cwd(), 'src/pages/tools/tap-counter.astro'), 'utf8');
    expect(tapSrc).toContain('countsByTitle');

    const unitSrc = readFileSync(resolve(process.cwd(), 'src/pages/tools/unit-price.astro'), 'utf8');
    expect(unitSrc).toContain('baseQuantity');
    expect(unitSrc).toContain('totalCost');
    expect(unitSrc).not.toContain('totalQuantity');

    expect(CALC_STEPS_META['team-balancer'].keyLine).not.toContain('9人分2隊');
    expect(CALC_STEPS_META['team-balancer'].plainStatic).not.toContain('9人分2隊');
    expect(CALC_STEPS_META['scoreboard'].plainStatic).toContain('籃球');
    expect(CALC_STEPS_META['scoreboard'].plainStatic).toContain('排球');
    expect(CALC_STEPS_META['scoreboard'].plainStatic).toContain('足球');
  });
});
