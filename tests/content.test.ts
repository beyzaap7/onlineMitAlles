import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ContentError,
  loadConcerts,
  loadContact,
  loadLegal,
  loadStrings,
  loadVideos,
} from '../src/lib/content';

function tmpYaml(name: string, body: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'content-'));
  const file = join(dir, name);
  writeFileSync(file, body, 'utf8');
  return file;
}

function concertError(body: string): string {
  try {
    loadConcerts(tmpYaml('concerts.yaml', body));
  } catch (e) {
    expect(e).toBeInstanceOf(ContentError);
    return (e as Error).message;
  }
  throw new Error('expected a ContentError');
}

describe('real content files', () => {
  it('load without errors', () => {
    expect(loadConcerts().length).toBeGreaterThan(0);
    expect(Array.isArray(loadVideos())).toBe(true);
    expect(loadStrings('tr').about.members).toHaveLength(5);
    expect(loadStrings('de').about.members).toHaveLength(5);
    expect(loadLegal().email).toBe('mitallesband@gmail.com');
    expect(loadContact().form_endpoint).toMatch(/^https:\/\/formspree\.io\/f\//);
    expect(Object.keys(loadStrings('tr').contact.subjects)).toHaveLength(4);
    expect(Object.keys(loadStrings('de').contact.subjects)).toHaveLength(4);
  });

  it('contain no em dashes or spaced en dashes', () => {
    for (const f of readdirSync('content')) {
      const text = readFileSync(join('content', f), 'utf8');
      expect(text.includes('—'), f).toBe(false);
      expect(text.includes(' – '), f).toBe(false);
    }
  });
});

describe('concert validation', () => {
  it('rejects a German-style date with a hint naming file and field', () => {
    const msg = concertError('- date: 21.11.2026\n');
    expect(msg).toContain('concerts.yaml');
    expect(msg).toContain('[0].date');
    expect(msg).toContain('YYYY-MM-DD');
  });

  it('rejects a date that does not exist', () => {
    expect(concertError('- date: 2026-02-30\n')).toContain('[0].date');
  });

  it('rejects malformed times', () => {
    expect(concertError('- date: 2026-11-21\n  time: 20.00\n')).toContain('HH:MM');
    expect(concertError('- date: 2026-11-21\n  time: "25:00"\n')).toContain('HH:MM');
  });

  it('accepts a quoted time', () => {
    const [c] = loadConcerts(tmpYaml('concerts.yaml', '- date: 2026-11-21\n  time: "20:00"\n'));
    expect(c.time).toBe('20:00');
    expect(c.door_sales).toBe(false);
  });

  it('rejects yes/no for door_sales', () => {
    expect(concertError('- date: 2026-11-21\n  door_sales: yes\n')).toContain('true or false');
  });

  it('requires https for the pretix URL and adds a trailing slash', () => {
    expect(concertError('- date: 2026-11-21\n  pretix_url: pretix.eu/mitalles/x\n')).toContain('https://');
    const [c] = loadConcerts(
      tmpYaml('concerts.yaml', '- date: 2026-11-21\n  pretix_url: https://pretix.eu/mitalles/x\n'),
    );
    expect(c.pretix_url).toBe('https://pretix.eu/mitalles/x/');
  });

  it('names a misspelled key', () => {
    expect(concertError('- date: 2026-11-21\n  venu: Somewhere\n')).toContain('venu');
  });
});

describe('video validation', () => {
  const video = (id: string) =>
    loadVideos(tmpYaml('videos.yaml', `- id: "${id}"\n  title:\n    tr: a\n    de: b\n`))[0].id;

  it('reduces YouTube URLs to the video id', () => {
    expect(video('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ');
    expect(video('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(video('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(video('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('rejects an invalid id', () => {
    expect(() => video('abc')).toThrow(ContentError);
  });
});

describe('strings validation', () => {
  it('fails when a key is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'strings-'));
    const tr = readFileSync('content/site.tr.yaml', 'utf8').replace(/\r\n/g, '\n').replace(/^meta:\n(  .*\n)+/m, '');
    writeFileSync(join(dir, 'site.tr.yaml'), tr, 'utf8');
    expect(() => loadStrings('tr', dir)).toThrow(/site\.tr\.yaml: meta/);
  });
});

describe('contact settings validation', () => {
  it('rejects a form address without https', () => {
    try {
      loadContact(tmpYaml('contact.yaml', 'form_endpoint: formspree.io/f/abc\n'));
      throw new Error('expected a ContentError');
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      const msg = (e as Error).message;
      expect(msg).toContain('contact.yaml');
      expect(msg).toContain('form_endpoint');
      expect(msg).toContain('https://formspree.io/f/');
    }
  });

  it('accepts a Formspree address and the placeholder', () => {
    expect(loadContact(tmpYaml('contact.yaml', 'form_endpoint: https://formspree.io/f/xyzab12\n')).form_endpoint).toBe(
      'https://formspree.io/f/xyzab12',
    );
    expect(loadContact(tmpYaml('contact.yaml', 'form_endpoint: TODO-FORMSPREE\n')).form_endpoint).toBe('TODO-FORMSPREE');
  });
});
