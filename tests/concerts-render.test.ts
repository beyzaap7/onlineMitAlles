import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import NextConcert from '../src/components/NextConcert.astro';
import PastConcerts from '../src/components/PastConcerts.astro';
import type { Concert } from '../src/lib/content';
import { loadStrings } from '../src/lib/content';

const tr = loadStrings('tr');
const render = async (C: any, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(C, { props });

const base: Concert = { date: '2027-03-06', door_sales: false, venue: 'TIMBALES Blaustern', city: 'Stuttgart' };

describe('NextConcert', () => {
  it('shows the coming-soon board without any ticket code', async () => {
    const html = await render(NextConcert, { concert: null, lang: 'tr', strings: tr });
    expect(html).toContain('Izgara ısınıyor.');
    expect(html).toContain('instagram.com/mitallesband');
    expect(html).not.toContain('data-pretix-event');
  });

  it('shows the buy button for a concert with a pretix shop', async () => {
    const html = await render(NextConcert, {
      concert: { ...base, time: '20:00', pretix_url: 'https://pretix.eu/mitalles/test/' },
      lang: 'tr',
      strings: tr,
    });
    expect(html).toContain('data-pretix-event="https://pretix.eu/mitalles/test/"');
    expect(html).toContain('BİLET AL · MIT ALLES, BİTTE');
    expect(html).toContain('Cumartesi, 06.03.2027');
    expect(html).toContain('20:00');
    expect(html).toContain('TIMBALES Blaustern');
  });

  it('notes door sales next to the buy button', async () => {
    const html = await render(NextConcert, {
      concert: { ...base, door_sales: true, pretix_url: 'https://pretix.eu/mitalles/test/' },
      lang: 'tr',
      strings: tr,
    });
    expect(html).toContain(tr.concerts.door_sales_note);
  });

  it('shows door-only sales without a buy link', async () => {
    const html = await render(NextConcert, { concert: { ...base, door_sales: true }, lang: 'tr', strings: tr });
    expect(html).toContain('Biletler kapıda.');
    expect(html).not.toContain('data-pretix-event');
  });

  it('shows the price note in the page language', async () => {
    const html = await render(NextConcert, {
      concert: { ...base, price_note: { tr: 'Bilet 15 €', de: 'Ticket 15 €' } },
      lang: 'tr',
      strings: tr,
    });
    expect(html).toContain('Bilet 15 €');
    expect(html).not.toContain('Ticket 15 €');
  });
});

describe('NextConcert free-text title', () => {
  it('marks a bandmate-written title so CSS does not uppercase it (MIT must not become MİT)', async () => {
    const html = await render(NextConcert, { concert: { ...base, title: 'Parti Mit Alles' }, lang: 'tr', strings: tr });
    expect(html).toMatch(/class="[^"]*free-text[^"]*"[^>]*>Parti Mit Alles</);
  });
});

describe('NextConcert stale guard', () => {
  it('ships the concert date and a hidden coming-soon fallback', async () => {
    const html = await render(NextConcert, { concert: base, lang: 'tr', strings: tr });
    expect(html).toContain('data-concert-date="2027-03-06"');
    expect(html).toMatch(/data-fallback[^>]*hidden|hidden[^>]*data-fallback/);
    expect(html).toContain('Izgara ısınıyor.');
  });
});

describe('PastConcerts', () => {
  it('lists past nights and never shows a place for the party', async () => {
    const html = await render(PastConcerts, {
      concerts: [
        { date: '2026-11-21', door_sales: false, venue: 'TIMBALES Blaustern', city: 'Stuttgart' },
        { date: '2026-07-04', door_sales: false, title: 'Parti Mit Alles' },
      ],
      lang: 'tr',
      strings: tr,
    });
    expect(html).toContain('21.11.2026');
    expect(html).toContain('TIMBALES Blaustern, Stuttgart');
    const party = html.slice(html.indexOf('04.07.2026'));
    expect(party).toContain('Parti Mit Alles');
    expect(party.slice(0, party.indexOf('</li>'))).not.toContain(',');
  });
});
