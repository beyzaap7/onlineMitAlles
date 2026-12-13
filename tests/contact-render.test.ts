import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ContactDialog from '../src/components/ContactDialog.astro';
import ContactForm from '../src/components/ContactForm.astro';
import { loadStrings } from '../src/lib/content';

const tr = loadStrings('tr');
const render = async (C: any, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(C, { props });

describe('ContactForm', () => {
  it('posts to the given endpoint with labelled fields and a honeypot', async () => {
    const html = await render(ContactForm, { strings: tr, endpoint: 'https://formspree.io/f/x1', idPrefix: 't' });
    expect(html).toContain('action="https://formspree.io/f/x1"');
    expect(html).toMatch(/method="POST"/i);
    expect(html.match(/<option[^>]*data-key=/g)).toHaveLength(4);
    for (const name of ['name', 'email', 'message']) {
      const id = html.match(new RegExp(`name="${name}"[^>]*id="([^"]+)"|id="([^"]+)"[^>]*name="${name}"`));
      expect(id, name).not.toBeNull();
      expect(html).toContain(`for="${id![1] ?? id![2]}"`);
    }
    expect(html).toContain('name="_gotcha"');
    expect(html).toContain('type="email"');
    expect(html).toContain('/datenschutz/');
  });
});

describe('ContactDialog', () => {
  it('is labelled by its heading and has a close button', async () => {
    const html = await render(ContactDialog, { lang: 'tr', strings: tr });
    const ref = html.match(/aria-labelledby="([^"]+)"/);
    expect(ref).not.toBeNull();
    expect(html).toContain(`id="${ref![1]}"`);
    expect(html).toContain('data-contact-close');
    expect(html).toContain(tr.contact.close);
  });
});
