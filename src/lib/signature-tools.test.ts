import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SIGNATURE_TOOL_IDS, TOOLS } from '../data/tools';

const EXPECTED_SIGNATURE_IDS = [
  'split-bill',
  'furniture-lift-check',
  'big-text-card',
  'furniture-layout',
  'hotpot-planner',
  'lai-see-budget',
  'whatsapp-link',
  'message-template-generator',
  'unit-price',
  'amount-in-words',
];

describe('SIGNATURE_TOOL_IDS configuration & sync', () => {
  it('contains exactly 10 tools in the locked order', () => {
    expect(SIGNATURE_TOOL_IDS).toHaveLength(10);
    expect(SIGNATURE_TOOL_IDS).toEqual(EXPECTED_SIGNATURE_IDS);
  });

  it('index.astro and 404.astro share SIGNATURE_TOOL_IDS directly', () => {
    const home = readFileSync(resolve(process.cwd(), 'src/pages/index.astro'), 'utf8');
    const notFound = readFileSync(resolve(process.cwd(), 'src/pages/404.astro'), 'utf8');
    expect(home).toContain('SIGNATURE_TOOL_IDS');
    expect(notFound).toContain('SIGNATURE_TOOL_IDS');
  });

  it('removed tools (mark-six-random, festival-banquet) remain intact as ready tools', () => {
    for (const id of ['mark-six-random', 'festival-banquet']) {
      expect(SIGNATURE_TOOL_IDS).not.toContain(id);
      const entry = TOOLS.find((t) => t.id === id);
      expect(entry?.ready).toBe(true);
      expect(existsSync(resolve(process.cwd(), `src/pages/tools/${id}.astro`))).toBe(true);
    }
  });
});
