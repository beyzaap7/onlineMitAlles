import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import DatenschutzContent from '../src/components/DatenschutzContent.astro';

const html = async () => (await AstroContainer.create()).renderToString(DatenschutzContent);

describe('Datenschutz text', () => {
  it('does not claim a data processing agreement with pretix that nobody has confirmed', async () => {
    expect(await html()).not.toContain('in unserem Auftrag');
  });
  it('mentions the payment provider and the USA transfer for Gmail', async () => {
    const text = await html();
    expect(text).toContain('Zahlungsdienstleister');
    const mail = text.slice(text.indexOf('Kontakt per E-Mail'));
    expect(mail.slice(0, mail.indexOf('<h2'))).toContain('USA');
  });
});
