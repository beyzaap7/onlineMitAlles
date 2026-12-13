// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { hideStaleConcert } from '../src/scripts/stale-concert';

beforeEach(() => {
  document.body.innerHTML = `
    <div class="board next" data-concert-date="2026-11-21"><a class="buy" href="#">Buy</a></div>
    <div class="board next empty" data-fallback hidden>Coming soon</div>`;
});

const concert = () => document.querySelector<HTMLElement>('[data-concert-date]')!;
const fallback = () => document.querySelector<HTMLElement>('[data-fallback]')!;

describe('hideStaleConcert', () => {
  it('keeps the concert on its own day in Berlin', () => {
    hideStaleConcert(document, new Date('2026-11-21T22:30:00Z'));
    expect(concert().hidden).toBe(false);
    expect(fallback().hidden).toBe(true);
  });

  it('swaps in the coming-soon board once the concert has passed (site not rebuilt)', () => {
    hideStaleConcert(document, new Date('2026-11-21T23:30:00Z'));
    expect(concert().hidden).toBe(true);
    expect(fallback().hidden).toBe(false);
  });
});
