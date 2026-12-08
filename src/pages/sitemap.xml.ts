// Every shareable view, for search engines.
import type { APIRoute } from 'astro';
import { views } from '../content/routes';

export const GET: APIRoute = ({ site }) => {
  const urls = views.map((v) => `  <url><loc>${new URL(v.path, site).href}</loc>${v.path === '/' ? '<priority>1.0</priority>' : ''}</url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
