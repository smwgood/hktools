import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS } from '../data/tools';

const VALID_DISCLAIMER_KINDS = new Set(['calculation', 'tool']);
const VALID_PRIVACY_PLACEMENTS = new Set(['input', 'footer']);
const SENSITIVE_INPUT_TOOLS = new Set([
  'big-text-card',
  'job-package-compare',
  'whatsapp-link',
  'salary-percent',
  'message-template-generator',
  'room-split-calc',
]);

describe('content hygiene & registry disclaimer/privacy governance', () => {
  it('every tool in TOOLS declares valid disclaimerKind and privacyNoticePlacement', () => {
    for (const tool of TOOLS) {
      expect(VALID_DISCLAIMER_KINDS.has(tool.disclaimerKind), `${tool.id} invalid disclaimerKind`).toBe(true);
      expect(VALID_PRIVACY_PLACEMENTS.has(tool.privacyNoticePlacement), `${tool.id} invalid privacyNoticePlacement`).toBe(true);
      if (SENSITIVE_INPUT_TOOLS.has(tool.id)) {
        expect(tool.privacyNoticePlacement, `${tool.id} must place privacy notice under input`).toBe('input');
      } else {
        expect(tool.privacyNoticePlacement, `${tool.id} must place privacy notice in footer`).toBe('footer');
      }
    }
  });

  it('package.json build gate runs Vitest, Astro build, and rendered-HTML hygiene check', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));
    expect(pkg.scripts.build).toBe('npm test && astro build && node scripts/verify-dist-hygiene.mjs');
  });

  it('big-text-card has no DataSourceNote and keeps 999 emergency advice', () => {
    const btc = readFileSync(resolve(process.cwd(), 'src/pages/tools/big-text-card.astro'), 'utf8');
    expect(btc).not.toContain('DataSourceNote');
    expect(btc).toContain('999');
  });

  it('ToolLayout derives disclaimer and footer privacy directly from TOOLS registry', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain("tool.disclaimerKind === 'tool' ? '工具結果僅供日常參考' : '計算結果僅供日常參考'");
    expect(layout).toContain("tool.privacyNoticePlacement === 'footer'");
  });
});
