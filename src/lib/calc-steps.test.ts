import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TOOLS } from '../data/tools';
import {
  CALC_STEPS_META,
  escapeHtml,
  buildMathCopyText,
  buildPlainCopyText,
} from './calc-steps-meta';

const FORBIDDEN_AUDIENCE_WORDS = ['教學', '家長', '老師', '學生', '功課', '溫習', '考試'];
const FORBIDDEN_SITE_TERMS = ['淘寶', '淘宝', '公斤', '內地', '計算機'];
const FORBIDDEN_STEP_LABELS = ['貼地版', '數學版', '列式', '複製數學步驟', '兩端'];

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  for (const ent of readdirSync(dir)) {
    const full = join(dir, ent);
    if (statSync(full).isDirectory()) walkSourceFiles(full, out);
    else if (/\.(astro|ts|js|json|css)$/.test(ent) && !full.endsWith('calc-steps.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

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

  it('removes all self-labeling words (貼地版/數學版/列式) site-wide across src/', () => {
    const files = walkSourceFiles(resolve(process.cwd(), 'src'));
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const word of FORBIDDEN_STEP_LABELS) {
        expect(content, `Forbidden label "${word}" found in ${file}`).not.toContain(word);
      }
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

describe('CalcSteps.astro structure, placement & share', () => {
  it('renders clean labels, default-closed folds, copy + share buttons, and zero jump links', () => {
    const comp = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(comp).toContain('<summary>點計出嚟？</summary>');
    expect(comp).toContain('<summary>數學步驟</summary>');
    expect(comp).toContain('<summary>點運作</summary>');
    expect(comp).toContain('📋 複製');
    expect(comp).not.toContain('複製數學步驟');
    expect(comp).toContain('↗ 分享');
    expect(comp).toContain('data-share-role="plain"');
    expect(comp).toContain('data-share-role="math"');
    expect(comp).toContain('data-share-role="how"');
    // No jump links left behind
    expect(comp).not.toContain('睇點計出嚟 ↓');
    expect(comp).not.toContain('睇點估 ↓');
    expect(comp).not.toContain('睇點運作 ↓');
    expect(comp).not.toContain('calc-jump-link');
    // Placement right below result card
    expect(comp).toContain('placeSection');
    expect(comp).toContain('.fx-rate-strip');
    expect(comp).toContain('.sb-share-row');
    expect(comp).toContain('.mtg-results-wrap');
    // Share includes UTM URL inside text only (no duplicate url field)
    expect(comp).toContain('utm_source=share');
    expect(comp).toContain('navigator.share({ text: full })');
    expect(comp).toContain('dataset.isEmpty');
    // Both <details> must be default-closed & NOT mutually exclusive
    expect(comp).not.toContain(' open>');
    expect(comp).not.toContain('<details name=');
    // Uses textContent only, never innerHTML
    expect(comp).not.toContain('.innerHTML');
    for (const word of FORBIDDEN_AUDIENCE_WORDS) {
      expect(comp).not.toContain(word);
    }
  });

  it('every ready tool except message-template-generator, whatsapp-link, and tau-ha-la hub has share result', () => {
    const exempt = new Set(['message-template-generator', 'whatsapp-link', 'tau-ha-la']);
    for (const tool of TOOLS) {
      if (!tool.ready || exempt.has(tool.id)) continue;
      const src = readFileSync(resolve(process.cwd(), `src/pages/tools/${tool.id}.astro`), 'utf8');
      const hasShare =
        src.includes('分享結果') ||
        src.includes('shareOrCopy') ||
        src.includes('buildResultShareText') ||
        src.includes('data-quick-share');
      expect(hasShare, `${tool.id}.astro should have share result button`).toBe(true);
    }
  });

  it('escapeHtml escapes HTML/XSS characters properly', () => {
    expect(escapeHtml('<script>"x"&\'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;'
    );
  });

  it('copy format helpers use clean titles without self-labels and return empty on placeholder', () => {
    expect(buildMathCopyText('集運體積重', '已知條件：40x30x30')).toContain('數學步驟');
    expect(buildPlainCopyText('集運體積重', '長闊高相乘')).toContain('點計出嚟');
    expect(buildMathCopyText('集運體積重', '—')).toBe('');
    expect(buildPlainCopyText('集運體積重', '')).toBe('');
  });

  it('wires dynamic kitCalcSteps sync across all required tools including scoreboard, cct, world-clock, mtg, and batch amount-in-words', () => {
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
      'scoreboard',
      'cha-chaan-teng-order',
      'world-clock',
      'message-template-generator',
    ];
    for (const id of dynamicTools) {
      const src = readFileSync(resolve(process.cwd(), `src/pages/tools/${id}.astro`), 'utf8');
      expect(src, `${id}.astro should call kitCalcSteps`).toContain('kitCalcSteps');
    }

    const comp = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(comp).toContain('awSinglePanel');
    expect(comp).toContain('awBatchPanel');

    const awSrc = readFileSync(resolve(process.cwd(), 'src/pages/tools/amount-in-words.astro'), 'utf8');
    expect(awSrc).toContain('placeAfter');
    expect(awSrc).toContain('batchPanel');
    expect(awSrc).toContain('整數部分：');
    expect(awSrc).toContain('無小數單位');
    expect(awSrc).toContain('合計拆解：');

    const flcSrc = readFileSync(resolve(process.cwd(), 'src/pages/tools/furniture-lift-check.astro'), 'utf8');
    expect(flcSrc).toContain('對角線參考');
    expect(flcSrc).toContain('math: mathSteps');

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
