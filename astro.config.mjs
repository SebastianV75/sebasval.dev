import { defineConfig } from 'astro/config';

export default defineConfig({
  // DEV_HOST lets another device open the dev server through a proxy.
  server: { host: '127.0.0.1', allowedHosts: process.env.DEV_HOST ? [process.env.DEV_HOST] : [] },
  site: 'https://sebasval.dev',
  i18n: { locales: ['en', 'es'], defaultLocale: 'en' },
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
});
