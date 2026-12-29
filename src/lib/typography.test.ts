import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (/\.(astro|ts|json)$/.test(name) && !name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Strip pure comment lines and known input-normalization regex lines
 * so we strictly verify all user-facing strings, HTML, templates, and JSON.
 */
function stripNonCopyLines(content: string, relPath: string): string {
  const lines = content.split(/\r?\n/);
  return lines
    .filter((line) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) return false;
      // Known regex normalizers that intentionally match fullwidth user input
      if (relPath.endsWith('calc-team-balancer-v2.ts') && /\[\\\(（\]/.test(t)) return false;
      if (relPath.endsWith('calc-recipe-scaler.ts') && t.includes('.replace(/／/g')) return false;
      return true;
    })
    .map((line) => {
      // Strip trailing inline JS/TS comments only when preceded by whitespace + //
      return line.replace(/\s+\/\/.*$/, '');
    })
    .join('\n');
}

describe('site-wide Chinese typography rules', () => {
  const root = resolve(process.cwd());
  const srcFiles = collectSourceFiles(join(root, 'src'));

  it('zero fullwidth slashes or parens (／ （ ）) in user-facing copy across src/', () => {
    const violations: string[] = [];

    for (const file of srcFiles) {
      const rel = relative(root, file).replace(/\\/g, '/');
      const raw = readFileSync(file, 'utf8');
      const cleaned = stripNonCopyLines(raw, rel);
      const hits = cleaned.match(/[／（）]/g);
      if (hits && hits.length > 0) {
        violations.push(`${rel}: ${hits.join('')} (${hits.length})`);
      }
    }

    expect(violations, `Fullwidth punctuation found:\n${violations.join('\n')}`).toEqual([]);
  });

  it('zero forbidden legacy/non-HK wording in user-facing copy across src/', () => {
    const banned = ['避坑', '分潤', '計算機', '軟體', '網路', '視頻', '信息', '默認', '緩存', '鏈接', '淘寶', '淘宝', '內地', '點擊', '機率', '尚差'];
    const violations: string[] = [];

    for (const file of srcFiles) {
      const rel = relative(root, file).replace(/\\/g, '/');
      const raw = readFileSync(file, 'utf8');
      const cleaned = stripNonCopyLines(raw, rel);
      for (const word of banned) {
        if (cleaned.includes(word)) {
          violations.push(`${rel}: "${word}"`);
        }
      }
      // Check 使費 and 分攤 outside internal search keywords lines
      const withoutKeywords = cleaned.split(/\r?\n/).filter((l) => !/^\s*keywords\s*:/.test(l)).join('\n');
      if (withoutKeywords.includes('使費')) {
        violations.push(`${rel}: "使費"`);
      }
      if (withoutKeywords.includes('分攤')) {
        violations.push(`${rel}: "分攤"`);
      }
    }

    expect(violations, `Forbidden wording found:\n${violations.join('\n')}`).toEqual([]);
  });
});
