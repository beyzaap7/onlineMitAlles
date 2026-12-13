// Contact form in a <dialog>. Openers are real links to the /kontakt/ page, so
// without JavaScript the same form works there. Nothing is sent to Formspree
// until the visitor presses send.

export interface ContactOptions {
  fetch?: typeof fetch;
}

export function initContact(root: ParentNode = document, opts: ContactOptions = {}): void {
  const doFetch = opts.fetch ?? window.fetch.bind(window);
  const dialog = root.querySelector<HTMLDialogElement>('dialog.contact-dialog');
  const form = dialog?.querySelector<HTMLFormElement>('form.contact-form');
  if (!dialog || !form || typeof dialog.showModal !== 'function') return;

  const fields = form.querySelector<HTMLElement>('[data-contact-fields]');
  const success = form.querySelector<HTMLElement>('[data-contact-success]');
  const error = form.querySelector<HTMLElement>('[data-contact-error]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const subject = form.elements.namedItem('subject') as HTMLSelectElement | null;
  const label = button?.textContent ?? '';
  let opener: HTMLElement | null = null;
  let sending = false;

  const show = (state: 'form' | 'success' | 'error') => {
    if (fields) fields.hidden = state === 'success';
    if (success) success.hidden = state !== 'success';
    if (error) error.hidden = state !== 'error';
  };

  root.querySelectorAll<HTMLAnchorElement>('a[data-contact-open]').forEach((a) => {
    a.addEventListener('click', (event) => {
      event.preventDefault();
      opener = a;
      const key = a.dataset.subject;
      if (subject && key) {
        const option = Array.from(subject.options).find((o) => o.dataset.key === key);
        if (option) subject.value = option.value;
      }
      show('form');
      dialog.showModal();
      form.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    });
  });

  dialog.querySelector('[data-contact-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    const honeypot = form.elements.namedItem('_gotcha') as HTMLInputElement | null;
    if (honeypot?.value) {
      show('success');
      return;
    }
    sending = true;
    if (button) {
      button.disabled = true;
      button.textContent = button.dataset.sending ?? label;
    }
    try {
      const response = await doFetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`Formspree answered ${response.status}`);
      form.reset();
      show('success');
    } catch {
      show('error');
    } finally {
      sending = false;
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  });
}
