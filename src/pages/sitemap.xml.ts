import { execFileSync } from 'node:child_process';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function getGitDate(filePath?: string): string | null {
  try {
    const args = ['-c', 'core.fsmonitor=false', 'log', '-1', '--format=%cs'];
    if (filePath) {
      args.push('--', filePath);
    }
    const out = execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return ISO_DATE_RE.test(out) ? out : null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = site ?? new URL('https://mkdv13.github.io');
  const projetos = (await getCollection('projetos')).sort((a, b) => a.data.ordem - b.data.ordem);
  const headDate = getGitDate() ?? new Date().toISOString().slice(0, 10);

  const projectEntries = projetos.map((p) => ({
    path: `/projetos/${p.id}/`,
    lastmod: p.data.atualizadoEm ?? getGitDate(`src/content/projetos/${p.id}.md`) ?? headDate,
  }));

  const homeBaseDate = getGitDate('src/pages/index.astro') ?? headDate;
  const homeLastmod = [homeBaseDate, ...projectEntries.map((e) => e.lastmod)].sort().at(-1) ?? headDate;

  const entries = [{ path: '/', lastmod: homeLastmod }, ...projectEntries];

  const urls = entries
    .map(({ path, lastmod }) => {
      const loc = new URL(path, baseUrl).toString();
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
