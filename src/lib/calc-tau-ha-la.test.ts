import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pickRandomRelaxUrl, RELAX_HUB_CARDS, RELAX_HUB_URL } from './calc-tau-ha-la';
import { TOOLS } from '../data/tools';

const readPage = (name: string) =>
  readFileSync(resolve(process.cwd(), 'src/pages/tools', name), 'utf8');

describe('tau-ha-la relax hub & interlinking', () => {
  it('1. hub三張卡準確連去breathing-guide、bubble-wrap、tap-counter', () => {
    expect(RELAX_HUB_CARDS.map((c) => c.url)).toEqual([
      '/tools/breathing-guide/',
      '/tools/bubble-wrap/',
      '/tools/tap-counter/',
    ]);
  });

  it('2. 求其去一款只會連去三款其中一頁', () => {
    const allowed = new Set(RELAX_HUB_CARDS.map((c) => c.url));
    expect(allowed.has(pickRandomRelaxUrl(0))).toBe(true);
    expect(allowed.has(pickRandomRelaxUrl(0.5))).toBe(true);
    expect(allowed.has(pickRandomRelaxUrl(0.99))).toBe(true);
  });

  it('3-6. 三頁均有返hub入口、相關工具無AA制夾錢、無罐頭免責句、呼吸安全提示只出現一次', () => {
    const pages: Record<string, string> = {
      'breathing-guide.astro': readPage('breathing-guide.astro'),
      'bubble-wrap.astro': readPage('bubble-wrap.astro'),
      'tap-counter.astro': readPage('tap-counter.astro'),
    };

    for (const [name, src] of Object.entries(pages)) {
      expect(src, `${name} hubLink`).toContain(`href: '${RELAX_HUB_URL}'`);
      expect(src, `${name} no split-bill`).not.toContain('split-bill');
      expect(src, `${name} no canned disclaimer`).not.toContain(
        '工具結果僅供日常參考，實際內容以你輸入及即時處理為準'
      );
      const visibleCheck = src.replace(/const STORE_KEY = 'hktools:[^']+';/g, '');
      expect(visibleCheck, `${name} no old brand`).not.toMatch(/852tools|hktools|公分|MVP/);
    }

    expect(pages['breathing-guide.astro']).toContain("relatedToolIds={['tau-ha-la', 'bubble-wrap', 'tap-counter']}");
    expect(pages['bubble-wrap.astro']).toContain("relatedToolIds={['tau-ha-la', 'breathing-guide', 'tap-counter']}");
    expect(pages['tap-counter.astro']).toContain("relatedToolIds={['tau-ha-la', 'breathing-guide', 'bubble-wrap']}");

    const safetyMatches = pages['breathing-guide.astro'].match(/如感到頭暈或不適請即停止/g) ?? [];
    expect(safetyMatches.length).toBe(1);
  });

  it('7-8. 泡泡完成狀態有下一步入口；震動開關預設關閉並防錯', () => {
    const bw = readPage('bubble-wrap.astro');
    expect(bw).toContain('全部撳爆，唞一唞再重新開始');
    expect(bw).toContain('href="/tools/breathing-guide/"');
    expect(bw).toContain('href="/tools/tau-ha-la/"');
    expect(bw).toContain('<input id="bwVibrate" type="checkbox" />');
    expect(bw).toContain('if (!vibrateEl.checked) return;');

    const tc = readPage('tap-counter.astro');
    expect(tc).toContain('<input id="tcVibrate" type="checkbox" />');
    expect(tc).toContain('if (vibrateEl.checked)');
  });

  it('9. hub已加入tools.ts(自動收錄sitemap及舒壓分類)', () => {
    const hub = TOOLS.find((t) => t.id === 'tau-ha-la');
    expect(hub).toBeDefined();
    expect(hub?.url).toBe(RELAX_HUB_URL);
    expect(hub?.category).toBe('relax');
    expect(hub?.ready).toBe(true);
    expect(hub?.title).toContain('舒壓角落');
  });
});
