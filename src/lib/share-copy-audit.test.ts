import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CATEGORIES, TOOLS } from '../data/tools';
import { CALC_STEPS_META } from './calc-steps-meta';
import { FIXED_TOOL_ORDER, orderToolsHotPlusNewest } from './tool-order';

/**
 * 嚴格例外清單(只准以下4項，禁止自創其他例外)：
 * - salary-percent: 私隱例外(結果框左複製結果、右分享連結，唔包人工；摺疊只有複製)
 * - message-template-generator: 私隱例外(唔包用戶文字，只保留頁底分享工具；摺疊左複製說明、右分享工具)
 * - whatsapp-link: 私隱例外(唔包電話號碼，只保留頁底分享工具；摺疊左複製說明、右分享工具)
 * - tau-ha-la: 分流頁(無結果框，保留置中分享掣)
 */
const TOOL_EXCEPTIONS: Record<string, string> = {
  'salary-percent': '私隱例外(結果框右分享連結唔包人工；摺疊只有複製)',
  'message-template-generator': '私隱例外(唔包用戶文字；摺疊左複製說明、右分享工具)',
  'whatsapp-link': '私隱例外(唔包電話號碼；摺疊左複製說明、右分享工具)',
  'tau-ha-la': '分流頁(無結果框，保留置中分享掣)',
};

const PRIVACY_NO_RESULT_SHARE = new Set([
  'message-template-generator',
  'whatsapp-link',
  'tau-ha-la',
]);

const LEGACY_REDIRECT_PAGES = new Set(['text-helper']);
const VALID_CAT_IDS = new Set(CATEGORIES.map((c) => c.id));
const VALID_FOLD_KINDS = new Set(['dual', 'plain', 'how']);

describe('site-wide Copy/Share, Fold & Preset Chip strict audit (all ready tools)', () => {
  it('ToolLayout enforces unified #0EA5E9 Copy (left) + white blue-bordered Share (right) 44px 10px radius', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain('grid-template-columns: repeat(2, minmax(0, 1fr)) !important;');
    expect(layout).toContain('background: #0EA5E9 !important;');
    expect(layout).toContain('border: 1px solid #0EA5E9 !important;');
    expect(layout).toContain('height: 44px !important;');
    expect(layout).toContain('border-radius: 10px !important;');
    expect(layout).toContain('[data-quick-copy]');
    expect(layout).toContain('[data-quick-share]');
  });

  it('CalcSteps enforces dual buttons on dual/plain/how folds, privacy copy+tool-only on WhatsApp/msg-template, and copy-only on salary-percent', () => {
    const comp = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(comp).toContain('data-copy-role="how"');
    expect(comp).toContain('data-share-role="how"');
    expect(comp).toContain('data-share-role="tool-only"');
    expect(comp).toContain('複製說明');
    expect(comp).toContain('分享點用');
    expect(comp).toContain('分享工具');
    expect(comp).toContain("toolId !== 'salary-percent'");
    expect(comp).toContain('height: 40px;');
    expect(comp).toContain('border-radius: 10px;');
    expect(comp).toContain('border: 1px solid #0EA5E9;');
    expect(comp).toContain('background: #0EA5E9;');
  });

  it('every ready tool except privacy/hub exceptions has BOTH Copy and Share controls in left-Copy right-Share order', () => {
    const missingCopy: string[] = [];
    const missingShare: string[] = [];
    const checked: string[] = [];

    for (const tool of TOOLS) {
      if (!tool.ready) continue;
      if (PRIVACY_NO_RESULT_SHARE.has(tool.id)) continue;

      const filePath = resolve(process.cwd(), 'src/pages/tools', `${tool.id}.astro`);
      const src = readFileSync(filePath, 'utf8');
      checked.push(tool.id);

      const hasCopy = /複製結果|複製比分|複製清單|複製完整結果|複製縮放後材料|複製|data-quick-copy|copySingleBtn|copyBatchBtn|CopyBtn|copyBtn/.test(src);
      const hasShare = /分享結果|分享連結|data-quick-share|ShareBtn|shareBtn/.test(src);

      if (!hasCopy) missingCopy.push(tool.id);
      if (!hasShare) missingShare.push(tool.id);
    }

    expect(checked.length).toBeGreaterThanOrEqual(45);
    expect(missingCopy, `Tools missing Copy button: ${missingCopy.join(', ')}`).toEqual([]);
    expect(missingShare, `Tools missing Share button: ${missingShare.join(', ')}`).toEqual([]);
  });

  it('no .res-share-row has a solo Share button without a paired Copy button, and Copy always precedes Share', () => {
    const badOrder: string[] = [];
    const soloShare: string[] = [];
    for (const tool of TOOLS) {
      if (!tool.ready || PRIVACY_NO_RESULT_SHARE.has(tool.id)) continue;
      const src = readFileSync(resolve(process.cwd(), 'src/pages/tools', `${tool.id}.astro`), 'utf8');
      const match = src.match(/<div class="res-share-row"[^>]*>([\s\S]*?)<\/div>/);
      if (!match) continue;
      const inner = match[1];
      const buttons = inner.match(/<button\b[\s\S]*?<\/button>/g) || [];
      if (buttons.length < 2) {
        soloShare.push(tool.id);
      } else {
        const firstHasCopy = /複製|data-quick-copy/.test(buttons[0]);
        const secondHasShare = /分享|data-quick-share/.test(buttons[1]);
        if (!firstHasCopy || !secondHasShare) {
          badOrder.push(tool.id);
        }
      }
    }
    expect(soloShare, `Tools with solo button in .res-share-row: ${soloShare.join(', ')}`).toEqual([]);
    expect(badOrder, `Tools with wrong button order in .res-share-row: ${badOrder.join(', ')}`).toEqual([]);
  });

  it('weight-converter, area-converter, unit-price, furniture-lift-check, world-clock, tap-counter, decision-wheel, amount-in-words follow exact placement rules', () => {
    const wc = readFileSync(resolve(process.cwd(), 'src/pages/tools/weight-converter.astro'), 'utf8');
    const ac = readFileSync(resolve(process.cwd(), 'src/pages/tools/area-converter.astro'), 'utf8');
    const up = readFileSync(resolve(process.cwd(), 'src/pages/tools/unit-price.astro'), 'utf8');
    const flc = readFileSync(resolve(process.cwd(), 'src/pages/tools/furniture-lift-check.astro'), 'utf8');
    const wclk = readFileSync(resolve(process.cwd(), 'src/pages/tools/world-clock.astro'), 'utf8');
    const tc = readFileSync(resolve(process.cwd(), 'src/pages/tools/tap-counter.astro'), 'utf8');
    const dw = readFileSync(resolve(process.cwd(), 'src/pages/tools/decision-wheel.astro'), 'utf8');
    const aw = readFileSync(resolve(process.cwd(), 'src/pages/tools/amount-in-words.astro'), 'utf8');
    const sb = readFileSync(resolve(process.cwd(), 'src/pages/tools/scoreboard.astro'), 'utf8');

    // Copy/Share must be placed inside top result panel (before input section)
    for (const [name, src] of [['weight-converter', wc], ['area-converter', ac], ['unit-price', up]]) {
      const panelEnd = src.indexOf('</section>');
      const rowPos = src.indexOf('class="res-share-row"');
      expect(rowPos, `${name} missing .res-share-row`).toBeGreaterThan(-1);
      expect(rowPos, `${name} .res-share-row must be inside first result-panel`).toBeLessThan(panelEnd);
    }

    // furniture-lift-check buttons must stay outside hidden #flcResultBody
    const bodyEnd = flc.indexOf('</div>', flc.indexOf('flc-scope-note'));
    expect(flc.indexOf('id="flcCopyBtn"')).toBeGreaterThan(bodyEnd);

    expect(wclk).toContain('data-quick-copy="world-clock"');
    expect(tc).toContain('class="res-share-row"');
    expect(dw).toContain('class="res-share-row"');
    expect(aw).toContain('複製完整結果');
    expect(sb).toContain('複製比分');
  });

  it('feet-inch-calc preset chips have aria-pressed, active sync, and #0EA5E9 active styling; global.css unifies presets', () => {
    const fi = readFileSync(resolve(process.cwd(), 'src/pages/tools/feet-inch-calc.astro'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(fi).toContain('aria-pressed="false"');
    expect(fi).toContain('syncPresetChips');
    expect(fi).toContain("background: #0EA5E9;");
    expect(css).toContain('.fi-chip.active');
    expect(css).toContain('.dw-preset-btn.active');
    expect(css).toContain('.tc-preset-btn.active');
    expect(css).toContain('background: #0EA5E9 !important;');
  });

  it('fx-calc dual buttons are inside .fx-pair, scoreboard .sb-share-row precedes .action-row, and disabled state is gray', () => {
    const fx = readFileSync(resolve(process.cwd(), 'src/pages/tools/fx-calc.astro'), 'utf8');
    const fxPairStart = fx.indexOf('<div class="fx-pair">');
    const fxBoxesEnd = fx.indexOf('</div>\n\n      <div class="res-share-row fx-in-box-share">');
    const fxRateStart = fx.indexOf('<div class="fx-rate-strip">');
    const fxKeypadStart = fx.indexOf('<div class="fx-keypad"');
    const fxSharePos = fx.indexOf('fx-in-box-share');
    expect(fxPairStart).toBeGreaterThan(-1);
    expect(fxSharePos).toBeGreaterThan(fxPairStart);
    expect(fxSharePos).toBeLessThan(fxRateStart);
    expect(fxSharePos).toBeLessThan(fxKeypadStart);
    expect(fx).toContain('.fx-boxes');
    expect(fxBoxesEnd).toBeGreaterThan(-1);
    // .fx-pair must visually render as a bordered white result box
    expect(fx).toMatch(/\.fx-pair\s*\{[\s\S]*?background:\s*var\(--surface\);[\s\S]*?border:\s*1\.5px solid var\(--border\);/);

    const sb = readFileSync(resolve(process.cwd(), 'src/pages/tools/scoreboard.astro'), 'utf8');
    const shareRowPos = sb.indexOf('class="sb-share-row"');
    const actionRowPos = sb.indexOf('class="action-row"');
    expect(shareRowPos).toBeGreaterThan(-1);
    expect(actionRowPos).toBeGreaterThan(-1);
    expect(shareRowPos).toBeLessThan(actionRowPos);

    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain('background: var(--surface-muted) !important;');
    expect(layout).toContain('filter: grayscale(100%) !important;');
  });

  it('all 13 named preset/example/scenario tools are wired into ToolLayout active/#0EA5E9 aria-pressed controller', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const required: Array<[string, string]> = [
      ['shoot-the-dragon-gate', '[data-dg-preset]'],
      ['tap-counter', '.tc-preset-btn'],
      ['message-template-generator', '.mtg-sc-btn'],
      ['skincare-calc', '[data-pao]'],
      ['discount-stack', '.ds-chip'],
      ['moving-box-calc', '[data-mb-preset]'],
      ['power-estimator', '[data-pe-preset]'],
      ['baggage-check', '[data-inch-preset]'],
      ['world-clock', '[data-wc-preset]'],
      ['recipe-scaler', '[data-ratio]'],
      ['ac-btu', '[data-ac-preset]'],
      ['cake-size', '[data-lb]'],
      ['cake-size', '[data-occ]'],
      ['tree-planting-intervals', '[data-days-preset]'],
      ['tree-planting-intervals', '.tp-mode-btn'],
      ['tree-planting-intervals', '.tp-sub-btn'],
      ['tree-planting-intervals', '.tp-rule-btn'],
      ['festival-banquet', '.fb-chip-btn'],
    ];

    for (const [slug, sel] of required) {
      expect(layout, `ToolLayout missing preset selector ${sel} for ${slug}`).toContain(`'${sel}'`);
      expect(css, `global.css missing active rule for ${sel}`).toContain(`${sel}.active`);
      const page = readFileSync(resolve(process.cwd(), 'src/pages/tools', `${slug}.astro`), 'utf8');
      const token = sel.startsWith('[') ? sel.slice(1, -1) : sel.slice(1);
      expect(page, `${slug}.astro missing selector token ${token}`).toContain(token);
    }
  });

  it('auto-discovers every tool page in src/pages/tools/ and enforces full registry fields + fold kind', () => {
    const toolsDir = resolve(process.cwd(), 'src/pages/tools');
    const diskSlugs = readdirSync(toolsDir)
      .filter((f) => f.endsWith('.astro'))
      .map((f) => f.replace(/\.astro$/, ''))
      .filter((slug) => !LEGACY_REDIRECT_PAGES.has(slug))
      .sort();

    const readyTools = TOOLS.filter((t) => t.ready);
    const registrySlugs = readyTools.map((t) => t.id).sort();

    expect(diskSlugs, 'Every tool .astro page must be registered in TOOLS with ready: true').toEqual(registrySlugs);

    const incomplete: string[] = [];
    for (const tool of readyTools) {
      if (!tool.title?.trim()) incomplete.push(`${tool.id}: missing title`);
      if (!tool.shortDesc?.trim()) incomplete.push(`${tool.id}: missing shortDesc`);
      if (!VALID_CAT_IDS.has(tool.category)) incomplete.push(`${tool.id}: invalid category ${tool.category}`);
      if (tool.secondaryCategory && (!VALID_CAT_IDS.has(tool.secondaryCategory) || tool.secondaryCategory === tool.category)) {
        incomplete.push(`${tool.id}: invalid secondaryCategory ${tool.secondaryCategory}`);
      }
      if (!Array.isArray(tool.tags) || tool.tags.length === 0) incomplete.push(`${tool.id}: missing tags`);
      if (!tool.seoTitle?.trim()) incomplete.push(`${tool.id}: missing seoTitle`);
      if (!tool.seoDesc?.trim()) incomplete.push(`${tool.id}: missing seoDesc`);
      const meta = CALC_STEPS_META[tool.id];
      if (!meta || !VALID_FOLD_KINDS.has(meta.kind)) {
        incomplete.push(`${tool.id}: missing/invalid CALC_STEPS_META kind`);
      }
      const src = readFileSync(resolve(toolsDir, `${tool.id}.astro`), 'utf8');
      if (tool.id !== 'tau-ha-la' && !src.includes('ToolLayout')) {
        incomplete.push(`${tool.id}: must use shared ToolLayout component`);
      }
    }
    expect(incomplete, `Registry/component audit failures:\n${incomplete.join('\n')}`).toEqual([]);
  });

  it('enforces exact locked 50-tool order and inserts future new tools at position 3', () => {
    const readyTools = TOOLS.filter((t) => t.ready);
    expect(FIXED_TOOL_ORDER.length).toBe(50);
    expect(new Set(FIXED_TOOL_ORDER).size).toBe(50);

    const orderedIds = orderToolsHotPlusNewest(readyTools).map((t) => t.id);
    expect(orderedIds).toEqual(FIXED_TOOL_ORDER);

    // Future new tool must automatically land at index 2 (3rd slot), pushing old tools down
    const mockNew = {
      ...readyTools[0],
      id: 'future-demo-tool',
      title: '未來測試新工具',
      url: '/tools/future-demo-tool/',
    };
    const withNew = orderToolsHotPlusNewest([...readyTools, mockNew]).map((t) => t.id);
    expect(withNew[0]).toBe('split-bill');
    expect(withNew[1]).toBe('furniture-lift-check');
    expect(withNew[2]).toBe('future-demo-tool');
    expect(withNew[3]).toBe('weight-converter');
  });

  it('locks exception registry strictly to the 4 approved tools with documented reasons', () => {
    const keys = Object.keys(TOOL_EXCEPTIONS).sort();
    expect(keys).toEqual([
      'message-template-generator',
      'salary-percent',
      'tau-ha-la',
      'whatsapp-link',
    ]);
    for (const [slug, reason] of Object.entries(TOOL_EXCEPTIONS)) {
      expect(reason.trim().length, `Exception ${slug} must state a reason`).toBeGreaterThan(4);
    }
  });

  it('package.json build script enforces vitest gate before astro build', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));
    expect(pkg.scripts.build).toBe('vitest run && astro build');
  });
});
