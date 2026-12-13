import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import About from '../src/components/About.astro';
import { loadStrings } from '../src/lib/content';

const tr = loadStrings('tr');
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
