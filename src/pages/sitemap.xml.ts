import type { APIRoute } from 'astro';
import { getPublishedTools } from '../data/tools';
import { getCategoryPages, getTagPages } from '../lib/taxonomy';

export const GET: APIRoute = ({ site }) => {
  const baseUrl = site ?? new URL('https://www.852kit.com');
  const categoryPaths = getCategoryPages().map((c) => c.url);
  const indexableTagPaths = getTagPages()
    .filter((t) => t.indexable)
    .map((t) => t.url);
  const toolPaths = getPublishedTools().map((t) => t.url);

  const paths = ['/', '/contact/', '/privacy/', ...categoryPaths, ...indexableTagPaths, ...toolPaths];

  const urlsXml = paths
    .map((path) => {
      const loc = new URL(path, baseUrl).toString();
      return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
