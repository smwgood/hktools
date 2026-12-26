import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildCanonicalUrl,
  buildResultShareText,
  buildShareUrl,
  buildToolShareText,
  shareOrCopy,
} from './share';
import { TOOLS } from '../data/tools';

describe('shared share helper', () => {
  it('1. generates exact canonical URL (clean) and UTM share URL (no user data)', () => {
    expect(buildCanonicalUrl('/tools/decision-wheel/')).toBe(
      'https://www.852kit.com/tools/decision-wheel/'
    );
    const utm = buildShareUrl('/tools/decision-wheel/', 'decision-wheel');
    expect(utm).toBe(
      'https://www.852kit.com/tools/decision-wheel/?utm_source=share&utm_medium=referral&utm_campaign=decision-wheel'
    );
    const parsed = new URL(utm);
    expect([...parsed.searchParams.keys()].sort()).toEqual([
      'utm_campaign',
      'utm_medium',
      'utm_source',
    ]);
  });

  it('2. URL appears exactly once in result share text and tool share text', () => {
    const resText = buildResultShareText({
      icon: '🎡',
      title: '今日食咩好？',
      resultText: '第1次抽中：茶餐廳',
      cta: '你都轉吓：',
      slug: 'decision-wheel',
      url: '/tools/decision-wheel/',
    });
    const urlHits = resText.match(/https:\/\/www\.852kit\.com/g) ?? [];
    expect(urlHits.length).toBe(1);
    expect(resText).toContain('🎡 今日食咩好？');
    expect(resText).toContain('第1次抽中：茶餐廳');
    expect(resText).toContain('你都轉吓：');
    expect(resText).toContain('utm_campaign=decision-wheel');

    const tool = TOOLS.find((t) => t.id === 'unit-price')!;
    const toolText = buildToolShareText(tool);
    expect((toolText.match(/https:\/\/www\.852kit\.com/g) ?? []).length).toBe(1);
    expect(toolText).toContain(`852Kit｜${tool.title}`);
    expect(toolText).toContain(tool.shortDesc);
  });

  it('3. handles Web Share success, user cancel (AbortError), and clipboard fallback', async () => {
    const shareOk = vi.fn().mockResolvedValue(undefined);
    const writeUnused = vi.fn().mockResolvedValue(undefined);
    expect(await shareOrCopy('hello', { share: shareOk, writeText: writeUnused })).toBe('shared');
    expect(shareOk).toHaveBeenCalledWith({ text: 'hello' });
    expect(writeUnused).not.toHaveBeenCalled();

    const abortErr = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    const shareAbort = vi.fn().mockRejectedValue(abortErr);
    expect(await shareOrCopy('hello', { share: shareAbort, writeText: writeUnused })).toBe('cancelled');
    expect(writeUnused).not.toHaveBeenCalled();

    const writeFallback = vi.fn().mockResolvedValue(undefined);
    expect(await shareOrCopy('fallback text', { share: undefined, writeText: writeFallback })).toBe('copied');
    expect(writeFallback).toHaveBeenCalledWith('fallback text');
  });

  it('4. third-category user-authored tools keep copy output free of 852kit links', () => {
    const mtg = readFileSync(resolve(process.cwd(), 'src/pages/tools/message-template-generator.astro'), 'utf8');
    expect(mtg).not.toContain('utm_source=share');

    const aw = readFileSync(resolve(process.cwd(), 'src/lib/calc-amount-in-words.ts'), 'utf8');
    const copyFnStart = aw.indexOf('export function buildBatchCopyText');
    const copyFnEnd = aw.indexOf('export function buildBatchShareText');
    expect(aw.slice(copyFnStart, copyFnEnd)).not.toContain('utm_source=share');

    const wa = readFileSync(resolve(process.cwd(), 'src/pages/tools/whatsapp-link.astro'), 'utf8');
    expect(wa).not.toContain('utm_source=share');
  });

  it('5. BaseLayout keeps canonical and og:url clean (no UTM) and includes og:title/og:description/twitter cards', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(layout).toContain('<link rel="canonical" href={canonicalUrl} />');
    expect(layout).toContain('<meta property="og:url" content={canonicalUrl} />');
    expect(layout).toContain('<meta property="og:title" content={title} />');
    expect(layout).toContain('<meta property="og:description" content={description} />');
    expect(layout).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(layout).toContain('<meta name="twitter:image" content={ogImageUrl} />');
    expect(layout).not.toContain('utm_source=share');
  });
});
