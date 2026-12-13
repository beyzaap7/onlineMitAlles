import type { Concert, Lang } from './content';

const berlinDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Berlin as YYYY-MM-DD. */
export function berlinToday(now: Date): string {
  return berlinDay.format(now);
}

/** Next concert = earliest one dated today or later (Berlin). Past = earlier ones, newest first. */
export function splitConcerts(
  concerts: Concert[],
  now: Date,
): { next: Concert | null; past: Concert[] } {
  const today = berlinToday(now);
  const upcoming = concerts.filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = concerts.filter((c) => c.date < today).sort((a, b) => b.date.localeCompare(a.date));
  return { next: upcoming[0] ?? null, past };
}

const LOCALES: Record<Lang, string> = { tr: 'tr-TR', de: 'de-DE' };

/** "2026-11-21" -> "21.11.2026" */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}.${m}.${y}`;
}

/** "2026-11-21" -> "Cumartesi, 21.11.2026" / "Samstag, 21.11.2026" */
export function formatConcertDate(date: string, lang: Lang): string {
  const noon = new Date(`${date}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat(LOCALES[lang], { weekday: 'long', timeZone: 'UTC' }).format(noon);
  return `${weekday}, ${shortDate(date)}`;
}
