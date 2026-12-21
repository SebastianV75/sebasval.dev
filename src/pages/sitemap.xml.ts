import type { APIRoute } from 'astro';
import { projectPath, projects, type Lang } from '../content';

export const GET: APIRoute = ({ site }) => {
  const urls = [
    ...['/', '/uses/'].flatMap((page) => [page, `/es${page}`]),
    ...(['story', 'case'] as const).flatMap((kind) =>
      projects.filter((p) => p[kind]).flatMap((p) => (['en', 'es'] satisfies Lang[]).map((lang) => projectPath(lang, p.id, kind))),
    ),
  ];
  const body = urls.map((url) => `  <url><loc>${new URL(url, site)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
