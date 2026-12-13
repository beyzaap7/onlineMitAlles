// Loads the pretix ticket widget only after a visitor presses a buy button,
// so opening the page contacts no third party. Without JavaScript, or when
// pretix cannot be loaded, the button is a plain link to the pretix shop.

type Lang = 'tr' | 'de';

interface PretixWindow extends Window {
  PretixWidget?: { open: (url: string) => void };
  pretixWidgetCallback?: () => void;
}

export interface PretixOptions {
  timeoutMs?: number;
  navigate?: (url: string) => void;
}

const loads = new Map<string, Promise<void>>();

/** Injects the pretix widget script and stylesheet once per event and resolves when pretix is ready. */
export function loadPretix(eventUrl: string, lang: Lang, timeoutMs = 8000): Promise<void> {
  const w = window as PretixWindow;
  if (w.PretixWidget) return Promise.resolve();
  const cached = loads.get(eventUrl);
  if (cached) return cached;

  const promise = new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('pretix timeout')), timeoutMs);
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const previous = w.pretixWidgetCallback;
    w.pretixWidgetCallback = () => {
      previous?.();
      done();
    };

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${eventUrl}widget/v1.css`;
    document.head.append(css);

    const script = document.createElement('script');
    script.src = `${new URL(eventUrl).origin}/widget/v1.${lang}.js`;
    script.async = true;
    script.addEventListener('error', () => {
      window.clearTimeout(timer);
      reject(new Error('pretix script failed'));
    });
    document.head.append(script);
  });

  loads.set(eventUrl, promise);
  promise.catch(() => loads.delete(eventUrl));
  return promise;
}

/** Turns every a[data-pretix-event] into a button that opens the pretix widget. */
export function initPretixButtons(root: ParentNode = document, opts: PretixOptions = {}): void {
  const navigate = opts.navigate ?? ((url: string) => window.location.assign(url));
  root.querySelectorAll<HTMLAnchorElement>('a[data-pretix-event]').forEach((a) => {
    a.addEventListener('click', (event) => {
      event.preventDefault();
      if (a.getAttribute('aria-busy') === 'true') return;
      const url = a.dataset.pretixEvent!;
      const lang = (a.dataset.lang === 'de' ? 'de' : 'tr') as Lang;
      const label = a.textContent;
      a.setAttribute('aria-busy', 'true');
      if (a.dataset.loading) a.textContent = a.dataset.loading;
      const reset = () => {
        a.removeAttribute('aria-busy');
        a.textContent = label;
      };
      loadPretix(url, lang, opts.timeoutMs).then(
        () => {
          reset();
          (window as PretixWindow).PretixWidget!.open(url);
        },
        () => {
          reset();
          navigate(url);
        },
      );
    });
  });
}
