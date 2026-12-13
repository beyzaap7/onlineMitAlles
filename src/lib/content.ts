import { readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';

export type Lang = 'tr' | 'de';
export const LANGS: Lang[] = ['tr', 'de'];

/** A content file has a wrong value. The message names the file, the field and how to fix it. */
export class ContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContentError';
  }
}

const DATE_HINT = 'use YYYY-MM-DD, for example 2026-11-21';
const TIME_HINT = 'use HH:MM in quotes, for example "20:00"';
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

function isRealDate(value: string): boolean {
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const text = z.string({ error: 'write some text here' }).min(1, { error: 'must not be empty' });
const localized = z.strictObject({ tr: text, de: text });

export const ConcertSchema = z.strictObject({
  date: z
    .string({ error: DATE_HINT })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: DATE_HINT })
    .refine(isRealDate, { error: `this date does not exist, ${DATE_HINT}` }),
  time: z
    .string({ error: TIME_HINT })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: TIME_HINT })
    .optional(),
  title: text.optional(),
  venue: text.optional(),
  city: text.optional(),
  pretix_url: z
    .string({ error: 'the full shop address, starting with https://' })
    .regex(/^https:\/\/[^\s/]+\.[^\s]+$/, { error: 'the full shop address, starting with https://' })
    .transform((url) => (url.endsWith('/') ? url : `${url}/`))
    .optional(),
  door_sales: z.boolean({ error: 'write true or false (not yes/no)' }).default(false),
  price_note: localized.optional(),
});
export type Concert = z.infer<typeof ConcertSchema>;

function extractYoutubeId(value: string): string {
  const s = value.trim();
  const patterns = [/[?&]v=([A-Za-z0-9_-]{11})/, /youtu\.be\/([A-Za-z0-9_-]{11})/, /\/shorts\/([A-Za-z0-9_-]{11})/, /\/embed\/([A-Za-z0-9_-]{11})/];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  return s;
}

export const VideoSchema = z.strictObject({
  id: z
    .string({ error: 'the YouTube video id or link' })
    .transform(extractYoutubeId)
    .pipe(z.string().regex(YOUTUBE_ID, { error: 'not a YouTube video id or link (an id has 11 characters)' })),
  title: localized,
});
export type Video = z.infer<typeof VideoSchema>;

const member = z.strictObject({ name: text, role: text });

export const StringsSchema = z.strictObject({
  meta: z.strictObject({ title: text, description: text }),
  nav: z.strictObject({
    concerts: text,
    about: text,
    photos: text,
    videos: text,
    language_label: text,
    other_language: text,
  }),
  hero: z.strictObject({ tag: text, photo_alt: text }),
  concerts: z.strictObject({
    heading: text,
    empty_title: text,
    empty_text: text,
    instagram_button: text,
    buy_button: text,
    buy_loading: text,
    door_sales_note: text,
    door_only: text,
    past_heading: text,
  }),
  about: z.strictObject({
    heading: text,
    bio: text,
    members: z.array(member).length(5, { error: 'list all five members' }),
  }),
  photos: z.strictObject({
    heading: text,
    photo_alt: text,
    credit: text,
    close: text,
    previous: text,
    next: text,
  }),
  videos: z.strictObject({ heading: text, play: text }),
  contact: z.strictObject({
    open_button: text,
    concert_link: text,
    menu_row: text,
    heading: text,
    subject_label: text,
    subjects: z.strictObject({ concert: text, booking: text, event: text, other: text }),
    name_label: text,
    email_label: text,
    message_label: text,
    send: text,
    sending: text,
    success_title: text,
    success_text: text,
    error_text: text.refine((t) => t.includes('mitallesband@gmail.com'), {
      error: 'must contain mitallesband@gmail.com so people can still reach the band',
    }),
    privacy_note: text,
    close: text,
    page_title: text,
  }),
  footer: z.strictObject({ impressum: text, datenschutz: text, photo_credit: text }),
  legal: z.strictObject({ notice: text.optional() }),
});
export type Strings = z.infer<typeof StringsSchema>;

export const LegalSchema = z.strictObject({
  name: text,
  street: text,
  postal_city: text,
  email: text,
});
export type Legal = z.infer<typeof LegalSchema>;

function label(file: string): string {
  const rel = relative(process.cwd(), resolve(file));
  return rel.startsWith('..') ? basename(file) : rel.replaceAll('\\', '/');
}

function formatPath(path: PropertyKey[]): string {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else out += out ? `.${String(part)}` : String(part);
  }
  return out || '(top level)';
}

function hint(issue: z.core.$ZodIssue): string {
  if (issue.code === 'unrecognized_keys') {
    return `unknown field(s) ${issue.keys.join(', ')}: check the spelling against the comment at the top of the file`;
  }
  if (issue.code === 'invalid_type' && /received undefined/.test(issue.message)) {
    return 'missing, add this field';
  }
  return issue.message;
}

function loadYaml<T>(file: string, schema: z.ZodType<T>): T {
  let raw: unknown;
  try {
    raw = parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new ContentError(`${label(file)}: not valid YAML: ${(e as Error).message}`);
  }
  const result = schema.safeParse(raw ?? null);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `${label(file)}: ${formatPath(i.path)}: ${hint(i)}`);
    throw new ContentError(lines.join('\n'));
  }
  return result.data;
}

const ENDPOINT_HINT = 'the Formspree form address, for example https://formspree.io/f/abcd1234';
export const FORM_PLACEHOLDER = 'TODO-FORMSPREE';

export const ContactSettingsSchema = z.strictObject({
  form_endpoint: z
    .string({ error: ENDPOINT_HINT })
    .refine((v) => v === FORM_PLACEHOLDER || /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(v), {
      error: ENDPOINT_HINT,
    }),
});
export type ContactSettings = z.infer<typeof ContactSettingsSchema>;

export function loadContact(file = 'content/contact.yaml'): ContactSettings {
  return loadYaml(file, ContactSettingsSchema);
}

export function loadConcerts(file = 'content/concerts.yaml'): Concert[] {
  return loadYaml(file, z.array(ConcertSchema, { error: 'the file must be a list of concerts' }));
}

export function loadVideos(file = 'content/videos.yaml'): Video[] {
  return loadYaml(file, z.array(VideoSchema, { error: 'the file must be a list of videos' }));
}

export function loadStrings(lang: Lang, dir = 'content'): Strings {
  return loadYaml(join(dir, `site.${lang}.yaml`), StringsSchema);
}

export function loadLegal(file = 'content/legal.yaml'): Legal {
  return loadYaml(file, LegalSchema);
}
