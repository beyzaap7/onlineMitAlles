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
});
