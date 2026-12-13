import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const hasDist = existsSync('dist/index.html');
const read = (p: string) => readFileSync(join('dist', p), 'utf8');

function allFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? allFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe.skipIf(!hasDist)('built layout (run `npm run build` first)', () => {
  it('sets the page language', () => {
    expect(read('index.html')).toMatch(/<html[^>]*lang="tr"/);
    expect(read('de/index.html')).toMatch(/<html[^>]*lang="de"/);
  });

  it('links both language versions with hreflang', () => {
    for (const page of ['index.html', 'de/index.html']) {
      const html = read(page);
      expect(html).toContain('hreflang="tr"');
      expect(html).toContain('hreflang="de"');
      expect(html).toContain('hreflang="x-default"');
    }
  });

  it('ships the latin-ext Montserrat subset for Turkish letters', () => {
    expect(allFiles('dist').some((f) => /montserrat.*latin-ext.*\.woff2$/i.test(f))).toBe(true);
  });

  it('has no venue section and no press kit anymore', () => {
    for (const page of ['index.html', 'de/index.html']) {
      const html = read(page);
      expect(html).not.toContain('id="booking"');
      expect(html).not.toContain('mit-alles-press.zip');
      expect(html).not.toContain('Nr.5');
    }
    expect(existsSync('dist/press')).toBe(false);
  });

  it('loads no third-party script on the home pages', () => {
    expect(read('index.html')).not.toMatch(/<script[^>]+src="https?:/);
    expect(read('de/index.html')).not.toMatch(/<script[^>]+src="https?:/);
  });

  it('links every contact opener to the localized fallback page', () => {
    const tr = read('index.html');
    expect(tr).toMatch(/<a[^>]*data-contact-open[^>]*data-subject="concert"|<a[^>]*data-subject="concert"[^>]*data-contact-open/);
    for (const m of tr.matchAll(/<a[^>]*data-contact-open[^>]*>/g)) expect(m[0]).toMatch(/href="[^"]*\/kontakt\/"/);
    for (const m of read('de/index.html').matchAll(/<a[^>]*data-contact-open[^>]*>/g))
      expect(m[0]).toMatch(/href="[^"]*\/de\/kontakt\/"/);
    expect(read('impressum/index.html')).toContain('data-contact-open');
    expect(tr).toContain('mailto:mitallesband@gmail.com');
  });

  it('builds the no-JS contact pages with a posting form', () => {
    for (const page of ['kontakt/index.html', 'de/kontakt/index.html']) {
      expect(existsSync(join('dist', page)), page).toBe(true);
      expect(read(page)).toMatch(/<form[^>]*action="https:\/\/formspree\.io\/f\//);
    }
  });
});
