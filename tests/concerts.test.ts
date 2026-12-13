import { describe, expect, it } from 'vitest';
import type { Concert } from '../src/lib/content';
import { berlinToday, formatConcertDate, splitConcerts } from '../src/lib/concerts';

const c = (date: string): Concert => ({ date, door_sales: false });

describe('berlinToday', () => {
  it('follows Berlin winter time around midnight', () => {
    expect(berlinToday(new Date('2026-11-21T22:30:00Z'))).toBe('2026-11-21');
    expect(berlinToday(new Date('2026-11-21T23:30:00Z'))).toBe('2026-11-22');
  });
  it('follows Berlin summer time around midnight', () => {
    expect(berlinToday(new Date('2026-07-04T21:30:00Z'))).toBe('2026-07-04');
    expect(berlinToday(new Date('2026-07-04T22:30:00Z'))).toBe('2026-07-05');
  });
});

describe('splitConcerts', () => {
  const list = [c('2027-03-01'), c('2026-11-21')];

  it('keeps a concert as next for the whole day in Berlin', () => {
    const { next } = splitConcerts(list, new Date('2026-11-21T22:30:00Z'));
    expect(next?.date).toBe('2026-11-21');
  });

  it('moves the concert to past after Berlin midnight', () => {
    const { next, past } = splitConcerts(list, new Date('2026-11-21T23:30:00Z'));
    expect(next?.date).toBe('2027-03-01');
    expect(past[0].date).toBe('2026-11-21');
  });

  it('returns no next concert when all are past, newest first', () => {
    const { next, past } = splitConcerts(
      [c('2026-09-12'), c('2026-07-04'), c('2026-11-21')],
      new Date('2026-12-13T12:00:00Z'),
    );
    expect(next).toBeNull();
    expect(past.map((x) => x.date)).toEqual(['2026-11-21', '2026-09-12', '2026-07-04']);
  });

  it('handles an empty list', () => {
    expect(splitConcerts([], new Date())).toEqual({ next: null, past: [] });
  });
});

describe('formatConcertDate', () => {
  it('formats with the weekday in each language', () => {
    expect(formatConcertDate('2026-11-21', 'tr')).toBe('Cumartesi, 21.11.2026');
    expect(formatConcertDate('2026-11-21', 'de')).toBe('Samstag, 21.11.2026');
  });
});
