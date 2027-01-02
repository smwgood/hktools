import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS } from '../data/tools';
import { countChars, getCategoryPages, getTagPages, getTagSlug, TAG_LEGACY_SLUG_MAP } from './taxonomy';

describe('site skeleton: categories, tags, search, and PageHeader', () => {
  it('defines all 7 independent category pages under /categories/ with 301 redirects from /category/*', () => {
    const cats = getCategoryPages();
    const redirects = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8');
    expect(cats).toHaveLength(7);
    const ids = cats.map((c) => c.id);
    expect(ids).toEqual(['food', 'travel', 'sports', 'shopping', 'home', 'utils', 'relax']);
    for (const c of cats) {
      expect(c.intro.length).toBeGreaterThanOrEqual(15);
      expect(c.seoTitle).toContain('852Kit');
      expect(c.seoDesc.length).toBeGreaterThanOrEqual(15);
      expect(c.url).toBe(`/categories/${c.id}/`);
      expect(redirects).toContain(`/category/${c.id} /categories/${c.id}/ 301`);
      expect(redirects).toContain(`/category/${c.id}/ /categories/${c.id}/ 301`);
    }
    expect(redirects).toContain('/category/* /categories/:splat 301');
    expect(cats.find((c) => c.id === 'sports')?.label).toBe('運動打波');
  });

  it('defines tag pages with Chinese URLs, indexable rule, and 301 redirects from legacy English slugs', () => {
    const tags = getTagPages();
    const redirects = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8');
    expect(tags.length).toBeGreaterThanOrEqual(10);
    for (const t of tags) {
      expect(t.intro.length).toBeGreaterThanOrEqual(15);
      expect(t.slug).toBe(t.label);
      expect(t.url).toBe(`/tag/${getTagSlug(t.label)}/`);
      expect(t.indexable).toBe(t.tools.length >= 2);
      const legacy = TAG_LEGACY_SLUG_MAP[t.label];
      if (legacy) {
        const encodedTarget = `/tag/${encodeURIComponent(t.label)}/`;
        expect(redirects).toContain(`/tag/${legacy} ${encodedTarget} 301`);
        expect(redirects).toContain(`/tag/${legacy}/ ${encodedTarget} 301`);
      }
    }
    const indexable = tags.filter((t) => t.indexable);
    const noindex = tags.filter((t) => !t.indexable);
    expect(indexable.length).toBeGreaterThan(0);
    expect(noindex.length).toBeGreaterThan(0);
  });

  it('sitemap includes all 7 categories, only indexable tag pages, and excludes /search/', () => {
    const sm = readFileSync(resolve(process.cwd(), 'src/pages/sitemap.xml.ts'), 'utf8');
    expect(sm).toContain('getCategoryPages');
    expect(sm).toContain('.filter((t) => t.indexable)');
    expect(sm).not.toContain('/search/');
  });

  it('BaseLayout has #0EA5E9 theme, toolbox logo, overlay menu with search form & flat link list', () => {
    const base = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(base).toContain('globalNavDrawer');
    expect(base).toContain('position: absolute;');
    expect(base).toContain('globalSearchForm');
    expect(base).toContain('globalSearchInput');
    expect(base).toContain('globalSearchResults');
    expect(base).toContain('/search/?q=');
    expect(base).toContain('🏠</span>主頁');
    expect(base).not.toContain('global-nav-title');
    expect(base).not.toContain('global-nav-home');
    expect(base).not.toContain('我的收藏');
    expect(base).not.toContain('最近用過');
    expect(base).toContain('/categories/');
    expect(base).toContain('#0EA5E9');
    expect(base).toContain('/icons/logo-toolbox.png');
    expect(base).toContain('/favicon.png');
    expect(base).not.toMatch(/fetch\(.*search/i);
  });

  it('search page is noindex, local-only, and home search supports Enter navigation', () => {
    const searchPage = readFileSync(resolve(process.cwd(), 'src/pages/search.astro'), 'utf8');
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(searchPage).toContain('robots="noindex,follow"');
    expect(searchPage).toContain('searchPageForm');
    expect(searchPage).toContain('searchPageInput');
    expect(searchPage).not.toMatch(/fetch\(/i);
    expect(home).toContain("/search/?q=");
    expect(home).toContain("e.key === 'Enter'");
  });

  it('global.css uses unified #0EA5E9 blue+white palette', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css).toContain('--sky: #0EA5E9');
    expect(css).toContain('--header-bg: #ffffff');
    expect(css).toContain('--accent: #0EA5E9');
    expect(css).toContain('text-align: justify');
    expect(css).toContain('text-align: left');
  });

  it('home page shows visible 852Kit H1 above intro copy without duplicating full subtitle', () => {
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    const base = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(base).toContain('<strong>852Kit</strong>');
    expect(base).toContain('<small>香港日常小工具</small>');
    expect(home).toContain('<h1>852Kit</h1>');
    expect(home).toContain('夾錢、格價、打邊爐、利是、傢俬入𨋢，香港人日常用得著嘅工具。你入嘅資料只喺自己部機計，唔會上傳伺服器。');
  });

  it('global.css uses local CJK font stack prioritizing JhengHei, PingFang HK, Noto Sans TC', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css).toContain("--font-body: 'Microsoft JhengHei', 'PingFang HK', 'Noto Sans TC'");
    expect(css).toContain('--font-heading:');
    expect(css).not.toMatch(/@font-face|fonts\.googleapis\.com/i);
  });

  it('ToolCard enforces fixed uniform height with 1-line title and 2-line balanced desc', () => {
    const card = readFileSync(resolve(process.cwd(), 'src/components/ToolCard.astro'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(card).toContain('tool-card-title');
    expect(card).toContain('tool-card-desc');
    expect(card).toContain('tool.cardTitle ?? tool.title');
    expect(css).toContain('font-size: 17px;');
    expect(css).toContain('height: 92px;');
    expect(css).toContain('height: calc(1.32em * 2);');
    expect(css).toContain('text-wrap: balance;');
    expect(home).toContain('hktools:sig-collapsed');
    expect(home).toContain('toggleSigBtn');
    expect(rules).toContain('ToolCard.astro');
    expect(rules).toContain('92px');
  });

  it('every tool card title fits cleanly on 1 line and desc fits balanced 2 lines', () => {
    const vw = (s: string) => {
      let w = 0;
      for (const ch of s) w += /[\u0000-\u00ff]/.test(ch) ? 0.55 : 1;
      return w;
    };
    const exactCharCount = (s: string) => Array.from(s.replace(/\s+/g, '')).length;
    // Legacy/verbatim exceptions explicitly kept unchanged unless owner asks to edit wording:
    const SUBTITLE_CHAR_ALLOWANCE: Record<string, [number, number]> = {
      'breathing-guide': [24, 31], // verbatim user wording (31 chars incl. digits/hyphens)
      'hotpot-planner': [23, 30], // kept untouched (23 chars)
      'festival-banquet': [23, 30], // kept untouched (23 chars)
      'ring-size': [23, 30], // kept untouched (23 chars)
    };
    for (const tool of TOOLS) {
      const displayTitle = tool.cardTitle ?? tool.title;
      expect(vw(displayTitle), `${tool.id} card title "${displayTitle}" too wide`).toBeLessThanOrEqual(11);
      const len = exactCharCount(tool.shortDesc);
      const [minLen, maxLen] = SUBTITLE_CHAR_ALLOWANCE[tool.id] ?? [24, 30];
      expect(len, `${tool.id} shortDesc "${tool.shortDesc}" (${len} chars) below ${minLen}`).toBeGreaterThanOrEqual(minLen);
      expect(len, `${tool.id} shortDesc "${tool.shortDesc}" (${len} chars) above ${maxLen}`).toBeLessThanOrEqual(maxLen);
      expect(vw(tool.shortDesc), `${tool.id} desc "${tool.shortDesc}" too long visually`).toBeLessThanOrEqual(29);
    }
  });

  it('CalcSteps avoids duplicate 常見問題 blocks by not rendering auto-appended calc-faq-inline', () => {
    const cs = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(cs).not.toContain('data-has-page-faq');
    expect(cs).not.toContain('id={`calcFaq-');
  });

  it('selected category tab and chip use #0EA5E9 blue bg with white text (not black)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(css).toContain('--selected-bg: #0EA5E9;');
    expect(css).toContain('--selected-text: #ffffff;');
    expect(home).toContain('background: var(--selected-bg);');
    expect(home).toContain('color: var(--selected-text);');
    expect(home).not.toMatch(/\.cat-tab\.active\s*\{[^}]*var\(--text\)/);
  });

  it('PageHeader reserves fixed 1-line title and 2-line subtitle heights', () => {
    const ph = readFileSync(resolve(process.cwd(), 'src/components/PageHeader.astro'), 'utf8');
    expect(ph).toContain('min-height: calc(1.28em * 1)');
    expect(ph).toContain('min-height: calc(1.45em * 2)');
    expect(ph).toContain('white-space: nowrap');
  });

  it('countChars accurately counts CJK characters and rules.md records range rule', () => {
    expect(countChars('AA制夾錢神器')).toBe(7);
    expect(countChars('酒店住宿連稅與服務費')).toBe(10);
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    expect(rules).toContain('8至14字');
    expect(rules).toContain('15至28字');
    expect(rules).toContain('PageHeader.astro');
    expect(TOOLS.filter((t) => t.ready).length).toBeGreaterThanOrEqual(40);
  });
});
