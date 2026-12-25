export const OG_IMAGE_VERSION = 'v1';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = 'image/png';
export const DEFAULT_OG_IMAGE_PATH = `/og/og-default-${OG_IMAGE_VERSION}.png`;

export function getToolOgImagePath(toolId: string): string {
  const safeId = toolId.trim().replace(/[^a-z0-9-]/gi, '');
  if (!safeId) return DEFAULT_OG_IMAGE_PATH;
  return `/og/og-${safeId}-${OG_IMAGE_VERSION}.png`;
}
