import { describe, expect, it } from 'vitest';
import { findBrokenLinks, findThirdPartyLoads } from '../scripts/check-dist.mjs';

const ok = 'tests/fixtures/dist-ok';
const bad = 'tests/fixtures/dist-bad';
const base = '/onlineMitAlles/';

describe('findBrokenLinks', () => {
  it('accepts a dist whose internal links all resolve under the base', () => {
    expect(findBrokenLinks(ok, base)).toEqual([]);
  });
  it('reports links without the base and missing files', () => {
    const found = findBrokenLinks(bad, base);
    expect(found.some((f) => f.includes('/de/'))).toBe(true);
    expect(found.some((f) => f.includes('missing.webp'))).toBe(true);
  });
});

describe('findThirdPartyLoads', () => {
  it('allows plain external links', () => {
    expect(findThirdPartyLoads(ok)).toEqual([]);
  });
  it('reports scripts, styles, images and iframes from other hosts', () => {
    const found = findThirdPartyLoads(bad).join('\n');
    expect(found).toContain('pretix.eu');
    expect(found).toContain('i.ytimg.com');
    expect(found).toContain('fonts.googleapis.com');
    expect(found).toContain('youtube-nocookie.com');
  });
});
