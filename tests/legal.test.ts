import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findPlaceholders } from '../scripts/check-impressum.mjs';
import { loadLegal } from '../src/lib/content';

describe('findPlaceholders', () => {
  it('lists the fields that still hold the placeholder', () => {
    expect(findPlaceholders(loadLegal())).toEqual(['name', 'street', 'postal_city']);
  });
  it('is empty once the data is filled in', () => {
    expect(
      findPlaceholders({ name: 'A B', street: 'Str. 1', postal_city: '70173 Stuttgart', email: 'x@y.de' }),
    ).toEqual([]);
  });
});

describe.skipIf(!existsSync('dist/index.html'))('built legal pages', () => {
  for (const page of ['impressum', 'datenschutz', 'de/impressum', 'de/datenschutz']) {
    it(`${page} exists and names the contact address`, () => {
      const file = `dist/${page}/index.html`;
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, 'utf8')).toContain('mitallesband@gmail.com');
    });
  }
  it('Turkish legal pages say the German text is binding', () => {
    expect(readFileSync('dist/impressum/index.html', 'utf8')).toContain('bağlayıcı');
    expect(readFileSync('dist/impressum/index.html', 'utf8')).toMatch(/<html[^>]*lang="tr"/);
  });
});
