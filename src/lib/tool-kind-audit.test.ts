import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TOOLS, getPublishedTools, type ToolKind } from '../data/tools';
import { getTagPages } from './taxonomy';

const VALID_TOOL_KINDS = new Set<ToolKind>([
  'calculation',
  'estimation',
  'conversion',
  'random',
  'communication',
  'text',
  'game',
  'relaxation',
]);

// Lookup-only conversion tools without formula arithmetic
const LOOKUP_CONVERSION_IDS = new Set(['lunar-calendar', 'world-clock']);

// Documented exceptions that override default foldKind for their toolKind
const FOLD_KIND_EXCEPTIONS: Record<string, string> = {
  'amount-in-words': '文字類例外:雙摺疊,HK$固定兩位小數包括.00',
};

describe('8-kind tool specification & site skeleton audit (all tools incl. unlisted)', () => {
  it('every tool in TOOLS declares a valid toolKind (one of 8)', () => {
    for (const tool of TOOLS) {
      expect(VALID_TOOL_KINDS.has(tool.toolKind), `${tool.id} invalid toolKind: ${tool.toolKind}`).toBe(true);
    }
  });

  it('every tool foldKind matches its toolKind spec', () => {
    for (const tool of TOOLS) {
      if (tool.toolKind === 'calculation' || tool.toolKind === 'estimation') {
        expect(tool.foldKind, `${tool.id} (${tool.toolKind}) must use dual fold`).toBe('dual');
      } else if (tool.toolKind === 'conversion') {
        const expected = LOOKUP_CONVERSION_IDS.has(tool.id) ? 'how' : 'dual';
        expect(tool.foldKind, `${tool.id} (conversion) foldKind mismatch`).toBe(expected);
      } else if (tool.toolKind === 'text') {
        if (FOLD_KIND_EXCEPTIONS[tool.id]) {
          expect(tool.exception, `${tool.id} must declare exception reason`).toBeTruthy();
        } else {
          expect(tool.foldKind, `${tool.id} (text) must use how fold`).toBe('how');
        }
      } else if (
        tool.toolKind === 'random' ||
        tool.toolKind === 'communication' ||
        tool.toolKind === 'game' ||
        tool.toolKind === 'relaxation'
      ) {
        expect(tool.foldKind, `${tool.id} (${tool.toolKind}) must use how fold`).toBe('how');
      }
    }
  });

  it('every tool page uses shared FAQ styling class when FAQ is present', () => {
    for (const tool of TOOLS) {
      const pagePath = resolve(process.cwd(), 'src/pages/tools', `${tool.id}.astro`);
      const src = readFileSync(pagePath, 'utf8');
      if (src.includes('<h2>常見問題</h2>')) {
        expect(
          /class="[^"]*(?:faq-section|-faq\b)[^"]*"/.test(src),
          `${tool.id} must use shared .faq-section or *-faq class for 常見問題`
        ).toBe(true);
      }
    }
  });

  it('every tool shortDesc is strictly 24-30 chars (no spaces)', () => {
    for (const tool of TOOLS) {
      const len = Array.from(tool.shortDesc.replace(/\s+/g, '')).length;
      expect(len, `${tool.id} shortDesc "${tool.shortDesc}" (${len} chars)`).toBeGreaterThanOrEqual(24);
      expect(len, `${tool.id} shortDesc "${tool.shortDesc}" (${len} chars)`).toBeLessThanOrEqual(30);
    }
  });

  it('unlisted tools remain isolated from published list and tags', () => {
    const publishedIds = new Set(getPublishedTools().map((t) => t.id));
    const publishedTags = new Set(getTagPages().map((t) => t.label));
    for (const tool of TOOLS) {
      if (tool.visibility === 'unlisted') {
        expect(publishedIds.has(tool.id), `unlisted tool ${tool.id} leaked into published list`).toBe(false);
        for (const tag of tool.tags) {
          const usedByPublished = getPublishedTools().some((p) => p.tags.includes(tag));
          if (!usedByPublished) {
            expect(publishedTags.has(tag), `unlisted-only tag ${tag} leaked into tag pages`).toBe(false);
          }
        }
      }
    }
  });
});
