import { existsSync, globSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

if (!existsSync('dist/sitemap.xml')) throw new Error('There is no dist/sitemap.xml: run `pnpm build` before the tests.');

/** Every page in the sitemap, so a new page is tested without adding it here. */
export const pages = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!).pathname);

/** Every page that was built, from its file. */
export const built = globSync('**/index.html', { cwd: 'dist' }).map((file) => `/${file.split(sep).slice(0, -1).map((part) => `${part}/`).join('')}`);
