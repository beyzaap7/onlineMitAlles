import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import About from '../src/components/About.astro';
import Booking from '../src/components/Booking.astro';
import { loadStrings } from '../src/lib/content';

const tr = loadStrings('tr');
const de = loadStrings('de');
const render = async (C: any, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(C, { props });

describe('About', () => {
  it('lists all five members with their roles', async () => {
    const html = await render(About, { strings: tr });
    expect(html.match(/class="menu-row"/g)).toHaveLength(5);
    expect(html).toContain('Murat');
    expect(html).toContain('Vokal');
    expect(html).toContain('Eril');
  });
});

describe('Booking', () => {
  it('offers mail contact, the press zip and both press bios', async () => {
    const html = await render(Booking, { strings: de, stringsTr: tr, stringsDe: de });
    expect(html).toContain('href="mailto:mitallesband@gmail.com"');
    expect(html).toMatch(/href="[^"]*press\/mit-alles-press\.zip"/);
    expect(html).toContain('Mit Alles, Stuttgart');
    expect(html).toContain('Mit Alles ist eine fünfköpfige');
    expect(html.match(/data-copy-target=/g)).toHaveLength(2);
  });
});
