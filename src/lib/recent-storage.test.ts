import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FAV_KEY = 'hktools:favorites';
const THEME_KEY = 'hktools:theme';
const RECENT_KEY = 'hktools:recent';

describe('最近用過 feature deletion audit', () => {
  it('index.astro removes #recentSection, #recentGrid, #clearRecentBtn, and keeps 我的收藏 -> 常用招牌 order', () => {
    const html = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    expect(html).not.toContain('最近用過');
    expect(html).not.toContain('recentSection');
    expect(html).not.toContain('recentGrid');
    expect(html).not.toContain('clearRecentBtn');
    expect(html).not.toContain('clear-recent-btn');
    expect(html).not.toContain(RECENT_KEY);

    const favIdx = html.indexOf('id="favSection"');
    const sigIdx = html.indexOf('id="signatureSection"');
    expect(favIdx).toBeGreaterThan(-1);
    expect(sigIdx).toBeGreaterThan(favIdx);
  });

  it('ToolLayout.astro does not write hktools:recent', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).not.toContain('最近用過');
    expect(layout).not.toContain(RECENT_KEY);
    expect(layout).not.toContain('RECENT_KEY');
    expect(layout).toContain(FAV_KEY);
  });

  it('BaseLayout.astro auto-clears legacy hktools:recent on load without touching favorites or theme', () => {
    const base = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(base).toContain(`localStorage.removeItem('${RECENT_KEY}')`);
    expect(base).not.toContain(`localStorage.removeItem('${FAV_KEY}')`);
    expect(base).not.toContain(`localStorage.removeItem('${THEME_KEY}')`);
    expect(base).not.toContain('最近用過');
  });

  it('privacy.astro removes 最近用過 wording and keeps 收藏清單 and 深淺色主題設定', () => {
    const privacy = readFileSync(resolve(process.cwd(), 'src/pages/privacy.astro'), 'utf8');
    expect(privacy).not.toContain('最近用過');
    expect(privacy).toContain('【收藏與外觀設定】');
    expect(privacy).toContain('收藏清單及深淺色主題設定');
  });

  it('rules.md documents the standing ban on 最近用過 tracking', () => {
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    expect(rules).toContain('唔記錄用戶用過邊啲工具');
    expect(rules).toContain(RECENT_KEY);
  });
});
