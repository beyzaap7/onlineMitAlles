// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const URL_ = 'https://pretix.eu/mitalles/test/';

type Mod = typeof import('../src/scripts/pretix');
let mod: Mod;
let navigate: ReturnType<typeof vi.fn>;

function button(): HTMLAnchorElement {
  document.body.innerHTML = `<a class="buy" href="${URL_}" data-pretix-event="${URL_}" data-lang="de" data-loading="Lädt...">Tickets</a>`;
  return document.querySelector('a')!;
}

const scripts = () => document.querySelectorAll('script[src*="pretix"]');
const links = () => document.querySelectorAll('link[href*="pretix"]');

beforeEach(async () => {
  vi.resetModules();
  document.head.innerHTML = '';
  delete (window as any).PretixWidget;
  delete (window as any).pretixWidgetCallback;
  mod = await import('../src/scripts/pretix');
  navigate = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('pretix click-to-load', () => {
  it('injects nothing before a click', () => {
    button();
    mod.initPretixButtons(document, { navigate });
    expect(scripts()).toHaveLength(0);
    expect(links()).toHaveLength(0);
  });

  it('loads the script and css once, even on a double click', () => {
    const a = button();
    mod.initPretixButtons(document, { navigate });
    a.click();
    a.click();
    expect(scripts()).toHaveLength(1);
    expect((scripts()[0] as HTMLScriptElement).src).toBe('https://pretix.eu/widget/v1.de.js');
    expect(links()).toHaveLength(1);
    expect((links()[0] as HTMLLinkElement).href).toBe('https://pretix.eu/mitalles/test/widget/v1.css');
  });

  it('shows a loading state while loading', () => {
    const a = button();
    mod.initPretixButtons(document, { navigate });
    a.click();
    expect(a.getAttribute('aria-busy')).toBe('true');
    expect(a.textContent).toBe('Lädt...');
  });

  it('opens the widget for the event when pretix is ready', async () => {
    const a = button();
    mod.initPretixButtons(document, { navigate });
    a.click();
    const open = vi.fn();
    (window as any).PretixWidget = { open };
    (window as any).pretixWidgetCallback();
    await Promise.resolve();
    await Promise.resolve();
    expect(open).toHaveBeenCalledWith(URL_);
    expect(navigate).not.toHaveBeenCalled();
    expect(a.getAttribute('aria-busy')).toBe(null);
    expect(a.textContent).toBe('Tickets');
  });

  it('falls back to the shop page when the script fails', async () => {
    const a = button();
    mod.initPretixButtons(document, { navigate });
    a.click();
    scripts()[0].dispatchEvent(new Event('error'));
    await Promise.resolve();
    await Promise.resolve();
    expect(navigate).toHaveBeenCalledWith(URL_);
  });

  it('falls back to the shop page after the timeout', async () => {
    vi.useFakeTimers();
    const a = button();
    mod.initPretixButtons(document, { navigate, timeoutMs: 8000 });
    a.click();
    await vi.advanceTimersByTimeAsync(8001);
    expect(navigate).toHaveBeenCalledWith(URL_);
  });
});
