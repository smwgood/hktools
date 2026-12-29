import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS } from '../data/tools';

/**
 * 例外清單：
 * - message-template-generator: 私隱例外(用戶文字唔入分享連結)
 * - whatsapp-link: 私隱例外(電話號碼唔入分享連結)
 * - tau-ha-la: 分流頁(無結果框)
 */
const EXEMPT_TOOL_IDS = new Set([
  'message-template-generator',
  'whatsapp-link',
  'tau-ha-la',
]);

describe('site-wide Copy/Share button audit (all ready tools)', () => {
  it('ToolLayout enforces unified #0EA5E9 Copy + white blue-bordered Share side-by-side layout', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain('grid-template-columns: repeat(2, minmax(0, 1fr)) !important;');
    expect(layout).toContain('background: #0EA5E9 !important;');
    expect(layout).toContain('border: 1px solid #0EA5E9 !important;');
    expect(layout).toContain('height: 44px !important;');
    expect(layout).toContain('border-radius: 10px !important;');
    expect(layout).toContain('[data-quick-copy]');
    expect(layout).toContain('[data-quick-share]');
  });

  it('every ready tool except privacy/hub exceptions has BOTH Copy and Share controls', () => {
    const missingCopy: string[] = [];
    const missingShare: string[] = [];
    const checked: string[] = [];

    for (const tool of TOOLS) {
      if (!tool.ready) continue;
      if (EXEMPT_TOOL_IDS.has(tool.id)) continue;

      const filePath = resolve(process.cwd(), 'src/pages/tools', `${tool.id}.astro`);
      const src = readFileSync(filePath, 'utf8');
      checked.push(tool.id);

      const hasCopy = /複製結果|複製清單|複製縮放後材料|複製|data-quick-copy|copySingleBtn|copyBatchBtn|CopyBtn|copyBtn/.test(src);
      const hasShare = /分享結果|分享連結|data-quick-share|ShareBtn|shareBtn/.test(src);

      if (!hasCopy) missingCopy.push(tool.id);
      if (!hasShare) missingShare.push(tool.id);
    }

    expect(checked.length).toBeGreaterThanOrEqual(45);
    expect(missingCopy, `Tools missing Copy button: ${missingCopy.join(', ')}`).toEqual([]);
    expect(missingShare, `Tools missing Share button: ${missingShare.join(', ')}`).toEqual([]);
  });

  it('no .res-share-row has a solo Share button without a paired Copy button', () => {
    const soloShare: string[] = [];
    for (const tool of TOOLS) {
      if (!tool.ready || EXEMPT_TOOL_IDS.has(tool.id)) continue;
      const src = readFileSync(resolve(process.cwd(), 'src/pages/tools', `${tool.id}.astro`), 'utf8');
      const match = src.match(/<div class="res-share-row"[^>]*>([\s\S]*?)<\/div>/);
      if (!match) continue;
      const inner = match[1];
      const buttonCount = (inner.match(/<button\b/g) || []).length;
      if (buttonCount < 2) {
        soloShare.push(tool.id);
      }
    }
    expect(soloShare, `Tools with solo button in .res-share-row: ${soloShare.join(', ')}`).toEqual([]);
  });
});
