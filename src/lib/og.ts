export const OG_IMAGE_VERSION = 'v1';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = 'image/png';
export const DEFAULT_OG_IMAGE_PATH = `/og/og-default-${OG_IMAGE_VERSION}.png`;

export interface SpecialPageOgEntry {
  image: string;
  alt: string;
}

/**
 * Hub / special pages that use BaseLayout directly (not ToolLayout)
 * and have dedicated 1200x630 PNG OG images under public/og/.
 */
export const SPECIAL_PAGE_OG_MAP: Record<string, SpecialPageOgEntry> = {
  '/tools/tau-ha-la/': {
    image: `/og/og-tau-ha-la-${OG_IMAGE_VERSION}.png`,
    alt: '唞吓啦舒壓角落｜852Kit',
  },
};

export const TOOL_OG_VERSION_MAP: Record<string, string> = {
  'hotpot-planner': 'v2',
};

export function getToolOgImagePath(toolId: string): string {
  const safeId = toolId.trim().replace(/[^a-z0-9-]/gi, '');
  if (!safeId) return DEFAULT_OG_IMAGE_PATH;
  const ver = TOOL_OG_VERSION_MAP[safeId] ?? OG_IMAGE_VERSION;
  return `/og/og-${safeId}-${ver}.png`;
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const withLeading = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function resolveOgMeta(
  pathname: string,
  opts?: { ogImage?: string; ogImageAlt?: string; title?: string }
): { ogImage: string; ogImageAlt: string } {
  const norm = normalizePathname(pathname);
  const special = SPECIAL_PAGE_OG_MAP[norm];
  const fallbackTitle = opts?.title ?? '852Kit';
  const defaultAlt = fallbackTitle === '852Kit' ? '852Kit｜香港日常工具箱' : fallbackTitle;

  if (opts?.ogImage) {
    return {
      ogImage: opts.ogImage,
      ogImageAlt: opts.ogImageAlt ?? special?.alt ?? defaultAlt,
    };
  }

  if (special) {
    return {
      ogImage: special.image,
      ogImageAlt: opts?.ogImageAlt ?? special.alt,
    };
  }

  return {
    ogImage: DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: opts?.ogImageAlt ?? defaultAlt,
  };
}
