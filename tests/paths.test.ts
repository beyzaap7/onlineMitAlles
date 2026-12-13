import { describe, expect, it } from 'vitest';
import { joinBase } from '../src/lib/paths';
import { siteAndBaseFor } from '../site.config.mjs';

describe('joinBase', () => {
  it('prefixes a rooted path with the base', () => {
    expect(joinBase('/onlineMitAlles/', '/de/')).toBe('/onlineMitAlles/de/');
  });
  it('prefixes a relative path with the base', () => {
    expect(joinBase('/onlineMitAlles/', 'press/mit-alles-press.zip')).toBe(
      '/onlineMitAlles/press/mit-alles-press.zip',
    );
  });
  it('works with a root base', () => {
    expect(joinBase('/', '/de/')).toBe('/de/');
  });
  it('returns the base with a trailing slash for an empty path', () => {
    expect(joinBase('/onlineMitAlles', '')).toBe('/onlineMitAlles/');
  });
});

describe('siteAndBaseFor', () => {
  it('uses GitHub Pages when no domain is set', () => {
    expect(siteAndBaseFor(null)).toEqual({
      site: 'https://beyzaap7.github.io',
      base: '/onlineMitAlles/',
    });
  });
  it('uses the custom domain at the root', () => {
    expect(siteAndBaseFor('onlinemitalles.com')).toEqual({
      site: 'https://onlinemitalles.com',
      base: '/',
    });
  });
});
