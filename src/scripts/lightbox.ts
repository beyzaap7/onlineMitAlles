// Gallery viewer on a native <dialog>. Each thumbnail is a link to the full-size
// photo, so without JavaScript the link simply opens the image.
import { stepIndex } from '../lib/lightbox-index';

export function initLightbox(root: ParentNode = document): void {
  const dialog = root.querySelector<HTMLDialogElement>('dialog.lightbox');
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]'));
  if (!dialog || links.length === 0 || typeof dialog.showModal !== 'function') return;

  const img = dialog.querySelector<HTMLImageElement>('img')!;
  const counter = dialog.querySelector<HTMLElement>('.counter');
  let index = 0;
  let opener: HTMLElement | null = null;

  const show = (i: number) => {
    index = i;
    const link = links[i];
    img.src = link.href;
    img.alt = link.querySelector('img')?.alt ?? '';
    if (counter) counter.textContent = `${i + 1} / ${links.length}`;
  };
  const step = (delta: -1 | 1) => show(stepIndex(index, delta, links.length));

  links.forEach((link, i) =>
    link.addEventListener('click', (event) => {
      event.preventDefault();
      opener = link;
      show(i);
      dialog.showModal();
    }),
  );

  dialog.querySelector('[data-action="close"]')?.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-action="prev"]')?.addEventListener('click', () => step(-1));
  dialog.querySelector('[data-action="next"]')?.addEventListener('click', () => step(1));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });
  dialog.addEventListener('close', () => {
    img.removeAttribute('src');
    opener?.focus();
  });

  let startX = 0;
  let startY = 0;
  dialog.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  });
}
