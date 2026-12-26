import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TOOLS } from '../data/tools';
import {
  DEFAULT_OG_IMAGE_PATH,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  SPECIAL_PAGE_OG_MAP,
  getToolOgImagePath,
  resolveOgMeta,
} from './og';

function readPngDimensions(filePath: string): { width: number; height: number; isPng: boolean } {
  const buf = readFileSync(filePath);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng = buf.length >= 24 && sig.every((b, i) => buf[i] === b);
  if (!isPng) return { width: 0, height: 0, isPng: false };
  return {
    isPng: true,
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('OG images and metadata', () => {
  it('default brand OG image exists, is 1200x630 PNG, and is under 300KB', () => {
    const filePath = join(process.cwd(), 'public', DEFAULT_OG_IMAGE_PATH.replace(/^\//, ''));
    expect(existsSync(filePath)).toBe(true);
    const dims = readPngDimensions(filePath);
    expect(dims).toEqual({ isPng: true, width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT });
    expect(statSync(filePath).size).toBeLessThanOrEqual(300 * 1024);
  });

  it('every tool in tools.ts has an existing 1200x630 PNG under 300KB', () => {
    for (const tool of TOOLS) {
      const rel = getToolOgImagePath(tool.id);
      const filePath = join(process.cwd(), 'public', rel.replace(/^\//, ''));
      expect(existsSync(filePath), `missing ${rel}`).toBe(true);
      const dims = readPngDimensions(filePath);
      expect(dims, `invalid dimensions for ${rel}`).toEqual({
        isPng: true,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
      });
      expect(statSync(filePath).size, `${rel} exceeds 300KB`).toBeLessThanOrEqual(300 * 1024);
    }
  });

  it('BaseLayout emits full Open Graph and Twitter card tags with clean canonical URLs', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(layout).toContain('<link rel="canonical" href={canonicalUrl} />');
    expect(layout).toContain('<meta property="og:url" content={canonicalUrl} />');
    expect(layout).toContain('<meta property="og:image" content={ogImageUrl} />');
    expect(layout).toContain('<meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />');
    expect(layout).toContain('<meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />');
    expect(layout).toContain('<meta property="og:image:type" content={OG_IMAGE_TYPE} />');
    expect(layout).toContain('<meta property="og:image:alt" content={resolvedOgImageAlt} />');
    expect(layout).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(layout).toContain('<meta name="twitter:image" content={ogImageUrl} />');
    expect(layout).not.toContain('utm_source=share');
  });

  it('ToolLayout falls back to DEFAULT_OG_IMAGE_PATH and sw.js does not precache /og/', () => {
    const toolLayout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(toolLayout).toContain('DEFAULT_OG_IMAGE_PATH');
    expect(toolLayout).toContain('existsSync(');

    const sw = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(sw).not.toContain('/og/og-');
  });

  it('resolves special hub pages like /tools/tau-ha-la/ to dedicated OG images and leaves zero unused PNGs', () => {
    const thl = resolveOgMeta('/tools/tau-ha-la/', { title: '唞吓啦 | 852Kit' });
    expect(thl.ogImage).toBe('/og/og-tau-ha-la-v1.png');
    expect(thl.ogImageAlt).toBe('唞吓啦舒壓角落｜852Kit');

    const home = resolveOgMeta('/', { title: '852Kit | 香港日常實用工具箱' });
    expect(home.ogImage).toBe(DEFAULT_OG_IMAGE_PATH);

    // Ensure every PNG file under public/og/ is mapped to default, a tool in TOOLS, or SPECIAL_PAGE_OG_MAP
    const mapped = new Set<string>([DEFAULT_OG_IMAGE_PATH.split('/').pop()!]);
    for (const tool of TOOLS) {
      mapped.add(getToolOgImagePath(tool.id).split('/').pop()!);
    }
    for (const entry of Object.values(SPECIAL_PAGE_OG_MAP)) {
      mapped.add(entry.image.split('/').pop()!);
    }

    const diskPngs = readdirSync(join(process.cwd(), 'public/og')).filter((f) => f.endsWith('.png'));
    const unmapped = diskPngs.filter((f) => !mapped.has(f));
    expect(unmapped).toEqual([]);
  });
});
