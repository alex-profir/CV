// What the build tells search engines (004 FR-060): `robots.txt` lets every
// crawler in and names the sitemap, and `sitemap.xml` lists every page's full
// address. The PDF is left out, so it doesn't compete with the pages. Pure:
// no Node or DOM import.
import type { Routes } from './routes.ts';

export const ROBOTS = { path: '/robots.txt', file: 'robots.txt' } as const;
export const SITEMAP = { path: '/sitemap.xml', file: 'sitemap.xml' } as const;

export function robotsText(origin: string): string {
  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${origin}${SITEMAP.path}`, ''].join('\n');
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(origin: string, routes: Routes): string {
  const urls = routes.pages.map((page) => `  <url><loc>${escapeXml(`${origin}${page.path}`)}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n');
}
