// @ts-check
import { defineConfig } from 'astro/config';
import { siteAndBase } from './site.config.mjs';

export default defineConfig({
  ...siteAndBase(),
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'tr',
    locales: ['tr', 'de'],
    routing: { prefixDefaultLocale: false },
  },
  image: {
    domains: ['i.ytimg.com'],
  },
});
