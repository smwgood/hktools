import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('site-wide back-to-top floating button', () => {
  it('BaseLayout.astro includes accessible 44x44 circular ↑ button with 400px threshold and reduced-motion support', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(layout).toContain('id="backToTopBtn"');
    expect(layout).toContain('aria-label="回到頂部"');
    expect(layout).toContain('>↑</button>');
    expect(layout).toContain('width: 44px;');
    expect(layout).toContain('height: 44px;');
    expect(layout).toContain('bttThreshold = 400');
    expect(layout).toContain('prefers-reduced-motion: reduce');
    expect(layout).toContain("behavior: reduced ? 'auto' : 'smooth'");
    expect(layout).toContain(':focus-visible');
    expect(layout).toContain('env(safe-area-inset-bottom)');
    expect(layout).toContain('visibility: hidden;');
  });
});
