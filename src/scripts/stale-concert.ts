// The site is rebuilt every night, but if a rebuild fails or GitHub pauses the
// schedule, a past concert would keep showing its ticket button. This swaps in the
// coming-soon board on the visitor's side once the concert day is over in Berlin.
import { berlinToday } from '../lib/concerts';

export function hideStaleConcert(root: ParentNode = document, now: Date = new Date()): void {
  const board = root.querySelector<HTMLElement>('[data-concert-date]');
  const fallback = root.querySelector<HTMLElement>('[data-fallback]');
  if (!board || !fallback) return;
  if (board.dataset.concertDate! < berlinToday(now)) {
    board.hidden = true;
    fallback.hidden = false;
  }
}
