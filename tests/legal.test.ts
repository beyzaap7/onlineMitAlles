import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findLaunchBlockers } from '../scripts/check-launch.mjs';
import { loadContact, loadLegal } from '../src/lib/content';

describe('findLaunchBlockers', () => {
  it('lists the Impressum fields that still hold the placeholder', () => {
    expect(findLaunchBlockers(loadLegal(), loadContact())).toEqual(['legal.name', 'legal.street', 'legal.postal_city']);
  });
  it('flags a contact form address that is still the placeholder', () => {
    const legal = { name: 'A B', street: 'Str. 1', postal_city: '70173 Stuttgart', email: 'x@y.de' };
    expect(findLaunchBlockers(legal, { form_endpoint: 'TODO-FORMSPREE' })).toEqual(['contact.form_endpoint']);
  });
  it('is empty once everything is filled in', () => {
    const legal = { name: 'A B', street: 'Str. 1', postal_city: '70173 Stuttgart', email: 'x@y.de' };
    expect(findLaunchBlockers(legal, { form_endpoint: 'https://formspree.io/f/xzegrgjr' })).toEqual([]);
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
