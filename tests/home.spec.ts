import { expect, setWeather, test, type Page } from './test';

const HOMES = [
  { path: '/', pause: 'pause sky', resume: 'resume sky' },
  { path: '/es/', pause: 'pausar cielo', resume: 'reanudar cielo' },
];

const sky = (page: Page) => page.locator('[data-sky] canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

for (const { path, pause, resume } of HOMES) {
  test(`${path} works with the keyboard alone`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('button', { name: pause })).toBeVisible();

    // A font that arrives late moves the page under the focused element.
    await page.evaluate(() => document.fonts.ready);

    const stops = page.locator('a[href], button');
    for (const stop of await stops.all()) {
      await page.keyboard.press('Tab');
      await expect(stop).toBeFocused();
      await expect(stop).toHaveCSS('outline-style', 'solid');
      // Scrolling rounds to whole pixels, so an edge can be cut by a fraction of one.
      await expect(stop).toBeInViewport({ ratio: 0.9 });
    }
  });

  test(`${path} pauses the sky, and it stays paused`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('button', { name: pause }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: resume })).toBeFocused();
    const before = await sky(page);
    await page.waitForTimeout(500);
    expect(await sky(page)).toBe(before);

    await page.reload();
    await expect(page.getByRole('button', { name: resume })).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: pause })).toBeFocused();
    const resumed = await sky(page);
    await expect.poll(() => sky(page)).not.toBe(resumed);
  });

  test(`${path} stays still with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    // The script has run once the clock shows; the sky is painted after its font loads.
    await expect(page.locator('[data-clock]')).toBeVisible();
    await expect(page.locator('[data-pause]')).not.toHaveAttribute('hidden');
    await expect(page.locator('[data-pause]')).toBeHidden();
    const before = await sky(page);
    for (const piece of await page.locator('article pre').all()) {
      await piece.hover();
      // Counted at once: some of these animations end in under half a second.
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    }
    await page.waitForTimeout(500);
    expect(await sky(page)).toBe(before);
  });

  test(`${path} keeps the name on one line while its font loads`, async ({ page }) => {
    // Never answered, so the page stays as it is before the font arrives.
    await page.route('**/openmono-extracondensedbold.woff2', () => {});
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => [...document.fonts].some((font) => font.family.includes('Narrow Fallback') && font.status === 'loaded'));
    for (const width of [720, 1100, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const lines = await page.locator('h1').evaluate((name) => name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight));
      expect.soft(Math.round(lines), `lines at ${width}px`).toBe(1);
    }
  });

  test(`${path} has a star for each project that leads to it`, async ({ page }) => {
    await page.goto(path);
    const stars = page.locator('[data-star]');
    const names = await page.locator('article h2').allTextContents();
    expect(await stars.locator('span').allTextContents()).toEqual(names);
    for (const [i, name] of names.entries()) {
      await stars.nth(i).click();
      await expect(page.locator('article:target h2')).toHaveText(name);
      await expect(page.locator('article:target h2')).toBeInViewport();
    }
  });

  for (const [width, text] of [[320, 100], [360, 100], [320, 125], [320, 150], [320, 200], [360, 200], [390, 200], [640, 100], [799, 100], [800, 100], [1440, 100]]) {
    test(`${path} keeps the stars apart from each other and from the menu at ${width}px with ${text}% text`, async ({ page }) => {
      // With motion, so that the pause button counts too. The sky is at its shortest here.
      await page.setViewportSize({ width: width!, height: 560 });
      await page.goto(path);
      await page.addStyleTag({ content: `html { font-size: ${text}% }` });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('[data-pause]')).toBeVisible();
      const clashes = await page.locator('.bar :is(a, button), [data-star]').evaluateAll((elements) => {
        const boxes = elements.map((el) => ({ name: el.textContent!.trim(), box: el.getBoundingClientRect() }));
        const outside = boxes.filter(({ box }) => box.left < 0 || box.right > innerWidth).map(({ name }) => `${name} is cut off`);
        const over = boxes.flatMap((a, i) =>
          boxes
            .slice(i + 1)
            .filter((b) => a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom)
            .map((b) => `${a.name} is over ${b.name}`),
        );
        return [...outside, ...over];
      });
      expect(clashes).toEqual([]);
      // Pointer areas are larger than the text: each control must still answer along its own top edge.
      const covered = await page.locator('.bar a.link, .bar button, [data-star]').evaluateAll((elements) =>
        elements
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return !el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + 1));
          })
          .map((el) => el.textContent!.trim()),
      );
      expect(covered).toEqual([]);
    });
  }
}

const STORM = { temperature_2m: 17.6, cloud_cover: 100, weather_code: 95, wind_speed_10m: 22 };

/** Cells of the sky that are drawn, over the hills. */
const drawn = (page: Page) =>
  page.locator('[data-sky] canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, Math.floor(canvas.height * 0.4));
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]) count++;
    return count / (data.length / 4);
  });

for (const [path, clear, thunder] of [['/', '21 °C, clear', '18 °C, thunderstorm'], ['/es/', '21 °C, despejado', '18 °C, tormenta eléctrica']] as const) {
  test(`${path} tells the weather, and loads no storm under a clear sky`, async ({ page }) => {
    const loaded: string[] = [];
    page.on('request', (request) => loaded.push(request.url()));
    await page.goto(path);
    await expect(page.locator('[data-weather]')).toContainText(clear);
    await page.waitForTimeout(300);
    expect(loaded.filter((url) => url.endsWith('.wasm'))).toEqual([]);
  });

  test(`${path} covers the sky when it is stormy, also with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('[data-weather]')).toContainText(clear);
    const before = await drawn(page);
    await setWeather(page, STORM);
    await page.reload();
    await expect(page.locator('[data-weather]')).toContainText(thunder);
    await expect.poll(() => drawn(page)).toBeGreaterThan(before + 0.03);
    const still = await sky(page);
    await page.waitForTimeout(500);
    expect(await sky(page)).toBe(still);
  });
}

test('the clouds move, and stop with the pause button', async ({ page }) => {
  await setWeather(page, STORM);
  await page.goto('/');
  const before = await drawn(page);
  await expect.poll(() => drawn(page), { timeout: 15_000 }).toBeGreaterThan(before + 0.03);
  await page.getByRole('button', { name: 'pause sky' }).click();
  const paused = await sky(page);
  await page.waitForTimeout(500);
  expect(await sky(page)).toBe(paused);
});

for (const [why, answer] of [
  ['is down', { status: 503 }],
  ['sends something else', { json: { current: { temperature_2m: null } } }],
] as const) {
  test(`the page stays quiet about the weather when Open-Meteo ${why}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://api.open-meteo.com/**', (route) => route.fulfill(answer));
    const asked = page.waitForResponse('https://api.open-meteo.com/**');
    await page.goto('/');
    await asked;
    await page.waitForTimeout(200);
    await expect(page.locator('[data-weather]')).toBeHidden();
    await expect(page.getByRole('button', { name: 'pause sky' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
