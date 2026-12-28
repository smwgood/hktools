import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS } from '../data/tools';
import { countChars, getCategoryPages, getTagPages, getTagSlug } from './taxonomy';

describe('site skeleton: categories, tags, search, and PageHeader', () => {
  it('defines all 7 independent category pages including travel and sports', () => {
    const cats = getCategoryPages();
    expect(cats).toHaveLength(7);
    const ids = cats.map((c) => c.id);
    expect(ids).toEqual(['food', 'travel', 'sports', 'shopping', 'home', 'utils', 'relax']);
    for (const c of cats) {
      expect(c.intro.length).toBeGreaterThanOrEqual(15);
      expect(c.seoTitle).toContain('852Kit');
      expect(c.seoDesc.length).toBeGreaterThanOrEqual(15);
      expect(c.url).toBe(`/category/${c.id}/`);
    }
    expect(cats.find((c) => c.id === 'sports')?.label).toBe('運動打波');
  });

  it('defines tag pages with indexable rule (>=2 tools -> index, 1 tool -> noindex)', () => {
    const tags = getTagPages();
    expect(tags.length).toBeGreaterThanOrEqual(10);
    for (const t of tags) {
      expect(t.intro.length).toBeGreaterThanOrEqual(15);
      expect(t.url).toBe(`/tag/${getTagSlug(t.label)}/`);
      expect(t.indexable).toBe(t.tools.length >= 2);
    }
    const indexable = tags.filter((t) => t.indexable);
    const noindex = tags.filter((t) => !t.indexable);
    expect(indexable.length).toBeGreaterThan(0);
    expect(noindex.length).toBeGreaterThan(0);
  });

  it('sitemap includes all 7 categories and only indexable tag pages', () => {
    const sm = readFileSync(resolve(process.cwd(), 'src/pages/sitemap.xml.ts'), 'utf8');
    expect(sm).toContain('getCategoryPages');
    expect(sm).toContain('.filter((t) => t.indexable)');
  });

  it('BaseLayout has sky-blue theme, global menu, and 100% local instant search', () => {
    const base = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(base).toContain('globalNavDrawer');
    expect(base).toContain('globalSearchInput');
    expect(base).toContain('globalSearchResults');
    expect(base).toContain('/#favSection');
    expect(base).toContain('/#recentSection');
    expect(base).toContain('#0284c7');
    expect(base).not.toMatch(/fetch\(.*search/i);
  });

  it('global.css uses unified sky-blue+white light mode, dark navy dark mode, orange accent', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css).toContain('--sky: #0284c7');
    expect(css).toContain('--header-bg: #ffffff');
    expect(css).toContain('--header-text: #0369a1');
    expect(css).toContain('--header-bg: #0f2342');
    expect(css).toContain('--accent: #e06110');
    expect(css).toContain('text-align: justify');
    expect(css).toContain('text-align: left');
  });

  it('home page uses required H1 and intro copy', () => {
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(home).toContain('852Kit香港日常小工具');
    expect(home).toContain('夾錢、格價、打邊爐、利是、傢俬入𨋢，香港人日常用得著嘅工具。你入嘅資料只喺自己部機計，唔會上傳Server。');
  });

  it('global.css uses local CJK font stack prioritizing JhengHei, PingFang HK, Noto Sans TC', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css).toContain("--font-body: 'Microsoft JhengHei', 'PingFang HK', 'Noto Sans TC'");
    expect(css).toContain('--font-heading:');
    expect(css).not.toMatch(/@font-face|fonts\.googleapis\.com/i);
  });

  it('ToolCard enforces fixed uniform height with 1-line title and 2-line reserved desc', () => {
    const card = readFileSync(resolve(process.cwd(), 'src/components/ToolCard.astro'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    expect(card).toContain('tool-card-title');
    expect(card).toContain('tool-card-desc');
    expect(css).toContain('height: 104px;');
    expect(css).toContain('height: calc(1.38em * 2);');
    expect(rules).toContain('ToolCard.astro');
    expect(rules).toContain('104px');
  });

  it('CalcSteps avoids duplicate 常見問題 blocks by merging into existing FAQ sections', () => {
    const cs = readFileSync(resolve(process.cwd(), 'src/components/CalcSteps.astro'), 'utf8');
    expect(cs).toContain('hasPageFaq');
    expect(cs).toContain('data-has-page-faq');
    expect(cs).toContain('calc-faq-merged');
  });

  it('selected category tab and chip use high-contrast blue bg with orange text (not black)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(css).toContain('--selected-bg: #0f2d52;');
    expect(css).toContain('--selected-text: #ffb067;');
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
