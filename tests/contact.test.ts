// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initContact } from '../src/scripts/contact';

const ENDPOINT = 'https://formspree.io/f/test123';

beforeEach(() => {
  const proto = HTMLDialogElement.prototype as any;
  proto.showModal = function () {
    this.open = true;
  };
  proto.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  document.body.innerHTML = `
    <a href="/kontakt/" data-contact-open data-subject="concert" id="opener">Bize yaz</a>
    <a href="/kontakt/" data-contact-open id="opener2">Kontakt</a>
    <dialog class="contact-dialog">
      <button type="button" data-contact-close>Kapat</button>
      <form class="contact-form" action="${ENDPOINT}" method="POST">
        <div data-contact-fields>
          <select name="subject">
            <option data-key="other" value="Diğer">Diğer</option>
            <option data-key="concert" value="Konser / bilet sorusu">Konser / bilet sorusu</option>
          </select>
          <input name="name" value="Ayşe" />
          <input name="email" type="email" value="ayse@example.com" />
          <textarea name="message">Merhaba</textarea>
          <input name="_gotcha" value="" />
          <button type="submit" data-sending="Gönderiliyor...">Gönder</button>
        </div>
        <p data-contact-success role="status" hidden>OK</p>
        <p data-contact-error role="alert" hidden>Hata</p>
      </form>
    </dialog>`;
});

const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const form = () => document.querySelector('form') as HTMLFormElement;
const button = () => document.querySelector('button[type=submit]') as HTMLButtonElement;
const success = () => document.querySelector<HTMLElement>('[data-contact-success]')!;
const error = () => document.querySelector<HTMLElement>('[data-contact-error]')!;
const submit = () => form().dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe('contact form', () => {
  it('sends nothing on page load', () => {
    const fetch = vi.fn();
    initContact(document, { fetch });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('opens the dialog with the subject from the opener', () => {
    initContact(document, { fetch: vi.fn() });
    const click = new MouseEvent('click', { cancelable: true, bubbles: true });
    document.getElementById('opener')!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(dialog().open).toBe(true);
    expect((form().elements.namedItem('subject') as HTMLSelectElement).value).toBe('Konser / bilet sorusu');
  });

  it('posts the form once, as JSON request, to the endpoint', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    initContact(document, { fetch });
    submit();
    await flush();
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers.Accept).toBe('application/json');
    const body = init.body as FormData;
    expect(body.get('name')).toBe('Ayşe');
    expect(body.get('email')).toBe('ayse@example.com');
    expect(body.get('message')).toBe('Merhaba');
    expect(body.get('subject')).toBe('Diğer');
  });

  it('sends only once on a double tap and shows the sending state', async () => {
    let resolve!: (v: unknown) => void;
    const fetch = vi.fn().mockReturnValue(new Promise((r) => (resolve = r)));
    initContact(document, { fetch });
    submit();
    submit();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(button().disabled).toBe(true);
    expect(button().textContent).toBe('Gönderiliyor...');
    resolve({ ok: true });
    await flush();
  });

  it('shows the success message when Formspree accepts', async () => {
    initContact(document, { fetch: vi.fn().mockResolvedValue({ ok: true }) });
    submit();
    await flush();
    expect(success().hidden).toBe(false);
    expect(error().hidden).toBe(true);
  });

  it('shows the error and keeps the text when Formspree rejects', async () => {
    initContact(document, { fetch: vi.fn().mockResolvedValue({ ok: false }) });
    submit();
    await flush();
    expect(error().hidden).toBe(false);
    expect((form().elements.namedItem('message') as HTMLTextAreaElement).value).toBe('Merhaba');
    expect(button().disabled).toBe(false);
    expect(button().textContent).toBe('Gönder');
  });

  it('shows the error when the network fails', async () => {
    initContact(document, { fetch: vi.fn().mockRejectedValue(new Error('offline')) });
    submit();
    await flush();
    expect(error().hidden).toBe(false);
  });

  it('pretends success for bots that fill the honeypot', async () => {
    const fetch = vi.fn();
    initContact(document, { fetch });
    (form().elements.namedItem('_gotcha') as HTMLInputElement).value = 'spam';
    submit();
    await flush();
    expect(fetch).not.toHaveBeenCalled();
    expect(success().hidden).toBe(false);
  });

  it('returns focus to the opener when closed', () => {
    initContact(document, { fetch: vi.fn() });
    const opener = document.getElementById('opener2')!;
    opener.dispatchEvent(new MouseEvent('click', { cancelable: true, bubbles: true }));
    (document.querySelector('[data-contact-close]') as HTMLButtonElement).click();
    expect(dialog().open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});
