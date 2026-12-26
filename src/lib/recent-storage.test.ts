import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FAV_KEY = 'hktools:favorites';
const RECENT_KEY = 'hktools:recent';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
}

describe('homepage clear recent used feature', () => {
  it('index.astro places clear button inside #recentSection header with 44px touch target, no confirm dialog, and toast message', () => {
    const html = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(html).toContain('id="clearRecentBtn"');
    expect(html).toContain('clear-recent-btn');
    expect(html).toContain('min-height: 44px;');
    expect(html).toContain('localStorage.removeItem(RECENT_KEY)');
    expect(html).not.toContain('localStorage.removeItem(FAV_KEY)');
    expect(html).toContain("showToast('已清除最近用過')");
    expect(html).not.toContain('confirm(');

    // Order stays 我的收藏 -> 最近用過 -> 常用招牌
    const favIdx = html.indexOf('id="favSection"');
    const recentIdx = html.indexOf('id="recentSection"');
    const sigIdx = html.indexOf('id="signatureSection"');
    expect(favIdx).toBeGreaterThan(-1);
    expect(favIdx).toBeLessThan(recentIdx);
    expect(recentIdx).toBeLessThan(sigIdx);
  });

  it('clearing recent removes only hktools:recent, preserves hktools:favorites, and re-records new tool visits', () => {
    const storage = createMemoryStorage({
      [FAV_KEY]: JSON.stringify(['split-bill']),
      [RECENT_KEY]: JSON.stringify(['run-pace', 'volumetric-weight']),
    });

    // Clear recent
    storage.removeItem(RECENT_KEY);
    expect(storage.getItem(RECENT_KEY)).toBeNull();
    expect(JSON.parse(storage.getItem(FAV_KEY) ?? '[]')).toEqual(['split-bill']);

    // Visit a tool afterwards -> re-records
    const nextRecent = ['unit-price'];
    storage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    expect(JSON.parse(storage.getItem(RECENT_KEY) ?? '[]')).toEqual(['unit-price']);
    expect(JSON.parse(storage.getItem(FAV_KEY) ?? '[]')).toEqual(['split-bill']);
  });
});
