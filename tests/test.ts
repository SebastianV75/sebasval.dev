import { test as base, type Page } from '@playwright/test';
export { expect, type Page } from '@playwright/test';

const CLEAR = { temperature_2m: 21.4, cloud_cover: 0, weather_code: 0, wind_speed_10m: 6, wind_direction_10m: 66 };

/** The weather the page will be told about, clear unless said otherwise. */
export const setWeather = (page: Page, current: Partial<typeof CLEAR> = {}) =>
  page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: { current: { ...CLEAR, ...current } } }));

/** Every test starts under a clear sky, so none depends on the real one. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await setWeather(page);
    await use(page);
  },
});
