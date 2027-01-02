import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS, SIGNATURE_TOOL_IDS, getPublishedTools } from '../data/tools';
import { getTagPages } from './taxonomy';
import { LOCKED_TOOL_ORDER } from './tool-order';

describe('visibility governance & mahjong-faan deletion audit', () => {
  it('every tool in TOOLS declares valid visibility (published | unlisted)', () => {
    for (const tool of TOOLS) {
      expect(['published', 'unlisted'], `${tool.id} invalid visibility`).toContain(tool.visibility);
    }
    const published = getPublishedTools();
    expect(published.length).toBe(TOOLS.filter((t) => t.ready && t.visibility === 'published').length);
  });

  it('mahjong-faan is completely deleted with 301 redirect to homepage', () => {
    expect(TOOLS.some((t) => t.id === 'mahjong-faan')).toBe(false);
    expect(SIGNATURE_TOOL_IDS).not.toContain('mahjong-faan');
    expect(LOCKED_TOOL_ORDER).not.toContain('mahjong-faan');
    expect(existsSync(resolve(process.cwd(), 'src/pages/tools/mahjong-faan.astro'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/lib/calc-mahjong-faan.ts'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'public/og/og-mahjong-faan-v1.png'))).toBe(false);

    const redirects = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8');
    expect(redirects).toContain('/tools/mahjong-faan / 301');
    expect(redirects).toContain('/tools/mahjong-faan/ / 301');

    const tags = getTagPages().map((t) => t.label);
    expect(tags).not.toContain('麻雀計番');
    expect(tags).not.toContain('打牌');

    const sw = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(sw).not.toContain('mahjong-faan');
  });

  it('public pages & sitemap filter through getPublishedTools and never leak unlisted tools', () => {
    expect(readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8')).toContain('getPublishedTools');
    expect(readFileSync(resolve(process.cwd(), 'src/pages/404.astro'), 'utf8')).toContain('getPublishedTools');
    expect(readFileSync(resolve(process.cwd(), 'src/pages/search.astro'), 'utf8')).toContain('getPublishedTools');
    expect(readFileSync(resolve(process.cwd(), 'src/pages/sitemap.xml.ts'), 'utf8')).toContain('getPublishedTools');
    expect(readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8')).toContain('getPublishedTools');
    expect(readFileSync(resolve(process.cwd(), 'src/lib/taxonomy.ts'), 'utf8')).toContain('getPublishedTools');
  });

  it('ToolLayout enforces noindex,nofollow and hides favorite and share on unlisted tools (no recent tracking)', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain("robots={isUnlisted ? 'noindex,nofollow' : undefined}");
    expect(layout).toContain('hideShare={isUnlisted}');
    expect(layout).not.toContain('hktools:recent');
    expect(layout).toContain('is-unlisted-tool');
  });
});
