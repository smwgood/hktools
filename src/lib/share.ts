export const SITE_ORIGIN = 'https://www.852kit.com';

export interface ShareToolMeta {
  id: string;
  title: string;
  shortDesc: string;
  url: string;
  icon?: string;
}

export function buildCanonicalUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return new URL(normalized, SITE_ORIGIN).toString();
}

export function buildShareUrl(path: string, campaignSlug: string): string {
  const u = new URL(buildCanonicalUrl(path));
  u.searchParams.set('utm_source', 'share');
  u.searchParams.set('utm_medium', 'referral');
  u.searchParams.set('utm_campaign', campaignSlug);
  return u.toString();
}

/**
 * Clean promotional share text for "分享呢款工具".
 * Never accepts or includes any user input or calculation results.
 */
export function buildToolShareText(tool: ShareToolMeta): string {
  const shareUrl = buildShareUrl(tool.url, tool.id);
  return `852kit｜${tool.title}\n${tool.shortDesc}\n${shareUrl}`;
}

/**
 * Result share text for group/result tools (single UTM URL embedded in text only).
 */
export function buildResultShareText(opts: {
  icon?: string;
  title: string;
  resultText: string;
  cta?: string;
  slug: string;
  url: string;
}): string {
  const shareUrl = buildShareUrl(opts.url, opts.slug);
  const heading = opts.icon ? `${opts.icon} ${opts.title}` : opts.title;
  const ctaLine = opts.cta?.trim() || '你都試吓：';
  const cleanResult = opts.resultText.trim();
  return `${heading}\n${cleanResult}\n\n${ctaLine}\n${shareUrl}`;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Share text directly (never passing a separate `url` field to avoid duplicate/dropped links in WhatsApp).
 * Falls back cleanly to clipboard copy when Web Share API is unavailable.
 * Silently returns 'cancelled' when the user dismisses the share sheet.
 */
export async function shareOrCopy(
  text: string,
  env?: {
    share?: (data: { text: string }) => Promise<void>;
    writeText?: (text: string) => Promise<void>;
  }
): Promise<ShareOutcome> {
  const shareFn =
    env?.share ??
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function'
      ? (data: { text: string }) => navigator.share(data)
      : undefined);

  if (shareFn) {
    try {
      await shareFn({ text });
      return 'shared';
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard fallback if share failed unexpectedly
    }
  }

  const writeFn =
    env?.writeText ??
    (typeof navigator !== 'undefined' && navigator.clipboard?.writeText
      ? (t: string) => navigator.clipboard.writeText(t)
      : undefined);

  if (writeFn) {
    try {
      await writeFn(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}
