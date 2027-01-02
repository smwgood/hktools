import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { TOOLS } from '../data/tools';

describe('result-hero color & font-size governance (all tools incl. unlisted)', () => {
  const globalCss = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

  it('defines unified result hero, secondary value, label, dark mode, and error tokens in global.css', () => {
    expect(globalCss).toMatch(/\.result-hero-value\s*\{[^}]*font-size:\s*40px;/s);
    expect(globalCss).toMatch(/\.result-hero-value\s*\{[^}]*font-weight:\s*800;/s);
    expect(globalCss).toMatch(/\.result-hero-value\s*\{[^}]*color:\s*#0EA5E9;/is);
    expect(globalCss).toMatch(/@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.result-hero-value\s*\{[^}]*font-size:\s*36px;/s);
    expect(globalCss).toMatch(/\[data-theme='dark'\]\s+\.result-hero-value\s*\{[^}]*color:\s*(#0EA5E9|#38bdf8);/is);
    expect(globalCss).toMatch(/\.result-sub-value\s*\{[^}]*font-size:\s*20px;/s);
    expect(globalCss).toMatch(/\.result-hero-label[\s\S]*?font-size:\s*14px;/s);
    expect(globalCss).toMatch(/\.result-panel\.is-error\s+\.result-hero-value[\s\S]*?color:\s*#dc2626;/is);
  });

  it('forbids per-tool font-size or color overrides on .result-hero-value across all active tools', () => {
    const toolMap = new Map(TOOLS.map((t) => [t.id, t]));
    const dir = resolve(process.cwd(), 'src/pages/tools');
    const files = readdirSync(dir).filter((f) => f.endsWith('.astro')).sort();
    const violations: string[] = [];

    for (const file of files) {
      const id = file.replace(/\.astro$/, '');
      const meta = toolMap.get(id);
      if (!meta) continue; // skip retired un-registered pages
      if (meta.toolKind === 'communication' && meta.exception?.includes('唔適用主結果大字規範')) {
        continue; // documented communication display-card exemption from registry
      }

      const content = readFileSync(join(dir, file), 'utf8');
      const heroTags = [...content.matchAll(/<[^>]*class="[^"]*result-hero-value[^"]*"[^>]*>/g)].map((m) => m[0]);

      // 1. No inline font-size or color override on .result-hero-value
      for (const tag of heroTags) {
        if (/style="[^"]*(font-size|color)\s*:/i.test(tag)) {
          violations.push(`${file}: inline style override on .result-hero-value -> ${tag}`);
        }
      }

      // 2. No local <style> rule overriding font-size or color on .result-hero-value or companion classes
      const styles = (content.match(/<style[\s\S]*?<\/style>/g) || []).join('\n');
      const companionClasses = new Set<string>();
      for (const tag of heroTags) {
        const cm = tag.match(/class="([^"]+)"/);
        if (!cm) continue;
        for (const cls of cm[1].split(/\s+/)) {
          if (cls && cls !== 'result-hero-value') companionClasses.add(cls);
        }
      }

      const directBlocks = styles.match(/\.result-hero-value[^{]*\{[^}]*\}/g) || [];
      for (const blk of directBlocks) {
        if (/(^|[;\s])(font-size|color)\s*:/i.test(blk)) {
          violations.push(`${file}: overrides .result-hero-value -> ${blk.replace(/\s+/g, ' ').trim()}`);
        }
      }

      for (const cls of companionClasses) {
        const re = new RegExp(`\\.${cls}\\s*\\{[^}]*\\}`, 'g');
        const blocks = styles.match(re) || [];
        for (const blk of blocks) {
          if (/(^|[;\s])(font-size|color)\s*:/i.test(blk)) {
            violations.push(`${file}: companion class .${cls} overrides font-size/color -> ${blk.replace(/\s+/g, ' ').trim()}`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
