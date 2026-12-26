import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const AUDITED_TOOLS = [
  'fx-calc',
  'baggage-check',
  'volumetric-weight',
  'lunar-calendar',
  'mark-six-random',
  'ac-btu',
  'power-estimator',
  'hotel-cost-calc',
  'trip-budget',
  'weight-converter',
  'area-converter',
  'feet-inch-calc',
  'world-clock',
  'cha-chaan-teng-order',
];

function readToolPage(slug: string): string {
  return readFileSync(resolve(process.cwd(), `src/pages/tools/${slug}.astro`), 'utf8');
}

describe('site-wide data source audit', () => {
  it('all 14 audited high-risk tool pages render DataSourceNote with 2026年12月 audit date', () => {
    for (const slug of AUDITED_TOOLS) {
      const content = readToolPage(slug);
      expect(content, `${slug} should import DataSourceNote`).toContain('DataSourceNote');
      expect(content, `${slug} should include 2026年12月`).toContain('2026年12月');
    }
  });

  it('high-risk defaults are clearly labeled as non-live examples or generic references', () => {
    const fx = readToolPage('fx-calc');
    expect(fx).toContain('例子匯率，非即時');
    expect(fx).toContain('銀行');

    const power = readToolPage('power-estimator');
    expect(power).toContain('例子參考價');
    expect(power).toContain('非即時電費表');

    const bag = readToolPage('baggage-check');
    expect(bag).toContain('通用行李參考預設');
    expect(bag).not.toContain('常見航空公司／行李預設');

    const cct = readToolPage('cha-chaan-teng-order');
    expect(cct).toContain('以店員理解為準');
  });

  it('official deeplinks are present for lunar-calendar, mark-six-random, and weight-converter', () => {
    expect(readToolPage('lunar-calendar')).toContain('https://www.hko.gov.hk/tc/gts/time/conversion.htm');
    expect(readToolPage('mark-six-random')).toContain('https://bet.hkjc.com/ch/marksix/');
    expect(readToolPage('weight-converter')).toContain('https://www.elegislation.gov.hk/hk/cap68');
  });

  it('privacy page stays synced with 2026年12月 audit date and keeps contact placeholder', () => {
    const privacy = readFileSync(resolve(process.cwd(), 'src/pages/privacy.astro'), 'utf8');
    expect(privacy).toContain('2026年12月');
    expect(privacy).toContain('[請於正式發布前填入聯絡電郵]');
  });
});
