import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { built, pages } from './pages';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** The space between letters, words and lines that WCAG 1.4.12 lets a reader set. */
const SPACED = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }';

/** Words of the page's tables that are broken in two although they fit on a line of their own. A hyphen is a fair place to break. */
const splitWords = (page: Page) =>
  page.evaluate(() => {
    const split: string[] = [];
    for (const cell of document.querySelectorAll('th, td')) {
      const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const text = texts.currentNode as Text;
        for (const { 0: word, index } of text.data.matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          const boxes = [...range.getClientRects()];
          const lines = new Set(boxes.map((box) => Math.round(box.top))).size;
          const width = boxes.reduce((sum, box) => sum + box.width, 0);
          if (lines > 1 && width <= cell.closest('table')!.clientWidth) split.push(word);
        }
      }
    }
    return split;
  });

test('the sitemap has every page, in both languages', () => {
  expect([...pages].sort()).toEqual([...built].sort());
  const english = pages.filter((path) => !path.startsWith('/es/'));
  const spanish = pages.filter((path) => path.startsWith('/es/'));
  expect(english.length).toBeGreaterThan(0);
  expect(spanish.map((path) => path.slice(3)).sort()).toEqual(english.sort());
});

for (const path of [...pages, '/404.html']) {
  for (const width of [320, 768, 1440]) {
    test(`${path} loads, fits and is accessible at ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

      // Redrawing the sky takes most of the processor; the button that resumes it still gets checked.
      await page.addInitScript(() => localStorage.setItem('sky', 'paused'));
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/es/') ? 'es' : 'en');
      await expect(page.locator('h1')).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);

      const extra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect.soft(await extra(), 'sideways overflow in pixels').toBe(0);
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
      await page.addStyleTag({ content: 'html { font-size: 200% }' });
      expect.soft(await extra(), 'sideways overflow in pixels with 200% text').toBe(0);
      expect.soft(await splitWords(page), 'words split between lines in a table with 200% text').toEqual([]);
      await page.addStyleTag({ content: `html { font-size: 100% } ${SPACED}` });
      expect.soft(await extra(), 'sideways overflow in pixels with more space between letters').toBe(0);
      if (width === 320) {
        // Just under the smallest common phone, where tables are at their tightest before they stack.
        for (const narrow of [344, 359]) {
          await page.setViewportSize({ width: narrow, height: 900 });
          expect.soft(await extra(), `sideways overflow in pixels at ${narrow}px with more space between letters`).toBe(0);
        }
      }
      expect(errors).toEqual([]);
    });
  }
}

test('internal links and files exist', async ({ page, request, baseURL }) => {
  const found = new Map<string, string>();
  for (const path of [...pages, '/404.html']) {
    await page.goto(path);
    const urls = await page.evaluate(() => [
      ...[...document.querySelectorAll<HTMLAnchorElement | HTMLLinkElement>('a[href], link[href]')].map((el) => el.href),
      ...[...document.querySelectorAll<HTMLImageElement | HTMLScriptElement>('img[src], script[src]')].map((el) => el.src),
      ...[...document.querySelectorAll<HTMLMetaElement>('meta[property="og:image"]')].map((el) => el.content),
    ]);
    for (const url of urls) {
      // Canonical, language and share image URLs carry the public domain: here they are looked up in this build.
      const local = url.replace('https://sebasval.dev', baseURL!);
      if (local.startsWith(`${baseURL}/`)) found.set(local, path);
    }
  }
  const broken: string[] = [];
  for (const [url, from] of found) {
    const response = await request.get(url);
    const { hash } = new URL(url);
    const missing = hash && !(await response.text()).includes(`id="${decodeURIComponent(hash.slice(1))}"`);
    if (!response.ok() || missing) broken.push(`${url} (in ${from}): ${missing ? 'no such id' : response.status()}`);
  }
  expect(found.size).toBeGreaterThan(pages.length);
  expect(broken).toEqual([]);
});

test('an unknown address shows the 404 page', async ({ page }) => {
  const response = await page.goto('/nothing-here/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('404');
});
