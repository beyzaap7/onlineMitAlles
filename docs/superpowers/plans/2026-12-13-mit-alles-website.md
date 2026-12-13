# Mit Alles Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the single-page Mit Alles band site (TR at `/`, DE at `/de/`) with concerts, bio, photos, videos, booking, legal pages and click-to-load pretix ticketing, deployed to GitHub Pages by GitHub Actions.

**Architecture:** Astro static site, no UI framework, plain CSS with custom properties. Editable content lives in YAML under `content/`, parsed with the `yaml` package (YAML 1.2, so dates and times stay strings) and validated with `zod` in `src/lib/content.ts`; a bad value throws at build time with a message naming file and field. Three small vanilla TS scripts (pretix loader, lightbox, YouTube facade) are the only client JavaScript. Python/Pillow scripts in `scripts/` prepare photos and brand images locally; they are not part of the build.

**Tech Stack:** Astro 7.x, TypeScript, Vitest 5.x (+ jsdom, Astro Container API), zod, yaml, @fontsource-variable/montserrat, Python 3 + Pillow 13 (stdlib `unittest`), GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-13-mit-alles-website-design.md`

## Global Constraints

- Code, file names, comments, README, commit messages: English. Site copy: Turkish and German. Talk to the user in Turkish.
- Never write the band's old name anywhere in the repo (code, content, alt text, EXIF, commit messages). It lives only in the git-ignored `.forbidden-words` file (Task 2). Run `npm run check:forbidden` before every push.
- Never name the original artists of covered songs (also kept in `.forbidden-words` where known).
- Copy: no em dashes (`—`) and no en dashes used as dashes, no emoji, no buzzwords. Run the `ig-human` skill on every new piece of copy and get the user's OK on it. Do not invent facts (years, venues, numbers, set lengths); ask the user.
- Photos: real band photos only, photographer credit "Esra (@framedbyesra)" in gallery caption, footer and press `CREDITS.txt`. EXIF stripped. No filters beyond light colour correction. Never redraw the logo.
- Palette: cream `#f3ead7`, red `#c8281e`, yellow `#f6c21c`, ink `#1b1b1b`, light cream `#fff6dc`. Headings Montserrat Black, uppercase, letter-spaced; "Nr.X" in red; dotted menu-row separators; tilted yellow sticker; black menu-board panels. No gradients, glassmorphism, icon grids.
- GDPR: no third-party request on page load. Fonts self-hosted; YouTube thumbnails downloaded at build time; YouTube iframe (`youtube-nocookie.com`) only after click; pretix script and CSS only after the buy button is pressed. No cookies, no analytics.
- Links: Instagram `https://www.instagram.com/mitallesband/`, YouTube `https://www.youtube.com/@mitallesband`, TikTok `https://www.tiktok.com/@mitallesband`, booking `mailto:mitallesband@gmail.com`.
- Members: Murat (vocals), Yılmaz (lead guitar), Egemen (rhythm guitar), Gökhan (bass), Eril (drums).
- Domain is one setting: `CUSTOM_DOMAIN` in `site.config.mjs` (`null` now, later `'onlinemitalles.com'`). With `null`, site is `https://beyzaap7.github.io` and base `/onlineMitAlles/`.
- Section anchors: `#concerts`, `#about`, `#photos`, `#videos`, `#booking`.
- Node via `export PATH="/c/Program Files/nodejs:$PATH"` in Git Bash. Python always as `python -I`. Never Read full-size photos; view small contact sheets only.
- Commits: author `133785069+beyzaap7@users.noreply.github.com` (already configured). Work on branch `site-v1`; end each commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Pushing to GitHub and creating the public repo are outward-facing: ask the user first (Task 13).

## Review Focus

1. **A bandmate mistypes a concert in the GitHub web editor** (`21.11.2026`, `20.00`, unquoted `door_sales: yes`, pretix URL without `https://`, a full YouTube link instead of an ID). Expect: the build fails with `content/concerts.yaml: [2].date: use YYYY-MM-DD, for example 2026-11-21`-style messages and the old site stays live; a pasted YouTube URL is accepted and reduced to the ID. Tests in Task 3.
2. **Concert day and midnight in Berlin while CI runs in UTC.** A concert on `2026-11-21` is still "next" at `2026-11-21T22:30:00Z` (23:30 Berlin) and is "past" at `2026-11-21T23:30:00Z` (00:30 Berlin, 22nd); same in summer time. Tests in Task 4.
3. **Site served under `/onlineMitAlles/`.** Every internal `href`/`src` in `dist/` resolves to a file; nothing points at `/` root by mistake. `scripts/check-dist.mjs` in Task 12, run in CI.
4. **pretix script blocked or slow** (ad blocker, bad mobile signal, double tap). Expect: one script tag at most; after an error or 8 s timeout the browser goes to the pretix shop URL. Tests in Task 7.
5. **Turkish letters and uppercase.** `İ ı ğ ş ç ö ü` render in Montserrat (latin-ext subset shipped) and `text-transform: uppercase` gives `BİZ KİMİZ` on TR pages because `<html lang="tr">`. Tests in Task 6 (lang attribute + latin-ext font file in `dist/`).

---

## File Structure

```
site.config.mjs                 CUSTOM_DOMAIN + GitHub Pages owner/repo (the one domain setting)
astro.config.mjs                site/base from site.config, i18n tr (no prefix) + de, image domain i.ytimg.com
vitest.config.ts                getViteConfig from astro/config
.nvmrc                          26
content/concerts.yaml           list of concerts (commented, with example)
content/videos.yaml             list of videos
content/site.tr.yaml            Turkish strings
content/site.de.yaml            German strings
content/legal.yaml              Impressum data, placeholders "TODO-IMPRESSUM"
src/lib/content.ts              zod schemas + loaders + ContentError
src/lib/concerts.ts             berlinToday, splitConcerts, formatConcertDate
src/lib/paths.ts                joinBase, withBase
src/lib/lightbox-index.ts       stepIndex (pure)
src/scripts/pretix.ts           click-to-load pretix
src/scripts/lightbox.ts         <dialog> gallery viewer
src/scripts/youtube-facade.ts   click-to-load YouTube
src/scripts/copy-text.ts        copy press bio
src/styles/global.css           tokens, base, menu row, board, sticker
src/layouts/BaseLayout.astro    <html lang>, head, hreflang, OG, fonts
src/components/                 TopBar, Hero, SectionHeading, MenuRow, NextConcert, PastConcerts,
                                About, Gallery, Videos, Booking, Footer, HomePage,
                                ImpressumContent, DatenschutzContent
src/pages/index.astro, de/index.astro, impressum.astro, datenschutz.astro,
          de/impressum.astro, de/datenschutz.astro
src/assets/photos/hero/hero.jpg, src/assets/photos/gallery/*.jpg
public/press/mit-alles-press.zip, public/og.jpg, public/favicon.*, public/apple-touch-icon.png
scripts/check_forbidden.py      old name / artist names / EXIF guard (reads .forbidden-words)
scripts/prepare_photos.py       resize, auto-orient, strip EXIF, contact sheet, press zip
scripts/make_brand_images.py    favicon + OG image from logo and hero
scripts/check-dist.mjs          broken internal links + third-party loads in dist
scripts/check-impressum.mjs     fails while legal.yaml has placeholders
scripts/tests/                  unittest for the Python scripts
tests/                          vitest tests + fixtures
.github/workflows/deploy.yml    test, build, check, deploy; daily cron
README.md
```

---

### Task 1: Scaffold Astro project with the single domain setting

**Files:**
- Create: `package.json`, `astro.config.mjs`, `site.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.nvmrc`, `src/lib/paths.ts`, `src/pages/index.astro` (temporary stub)
- Modify: `.gitignore` (add `.forbidden-words`, `__pycache__/`)
- Test: `tests/paths.test.ts`

**Interfaces:**
- Produces: `joinBase(base: string, path: string): string`, `withBase(path: string): string` (uses `import.meta.env.BASE_URL`); `site.config.mjs` exports `CUSTOM_DOMAIN: string | null`, `GITHUB_OWNER = 'beyzaap7'`, `GITHUB_REPO = 'onlineMitAlles'`, `siteAndBase(): { site: string; base: string }`.
- npm scripts: `dev`, `build`, `preview`, `test` (`vitest run`), `check:forbidden` (`python -I scripts/check_forbidden.py`), `check:dist` (`node scripts/check-dist.mjs dist`), `check:launch` (`node scripts/check-impressum.mjs`).

- [ ] **Step 1:** `git switch -c site-v1`. Create the project with `npm create astro@latest . -- --template minimal --typescript strict --no-git --install --skip-houston` (keep existing files), then `npm i zod yaml @fontsource-variable/montserrat` and `npm i -D vitest jsdom`.
- [ ] **Step 2: Write the failing test** `tests/paths.test.ts`:
  - `joinBase('/onlineMitAlles/', '/de/')` → `'/onlineMitAlles/de/'`
  - `joinBase('/onlineMitAlles/', 'press/mit-alles-press.zip')` → `'/onlineMitAlles/press/mit-alles-press.zip'`
  - `joinBase('/', '/de/')` → `'/de/'`; `joinBase('/onlineMitAlles', '')` → `'/onlineMitAlles/'`
  - `siteAndBase()` with `CUSTOM_DOMAIN = null` → `{ site: 'https://beyzaap7.github.io', base: '/onlineMitAlles/' }` (export a `siteAndBaseFor(domain)` helper so the test can pass `'onlinemitalles.com'` → `{ site: 'https://onlinemitalles.com', base: '/' }`).
- [ ] **Step 3:** Run `npx vitest run tests/paths.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `site.config.mjs` and `src/lib/paths.ts`. `astro.config.mjs`: `...siteAndBase()`, `trailingSlash: 'always'`, `i18n: { defaultLocale: 'tr', locales: ['tr','de'], routing: { prefixDefaultLocale: false } }`, `image: { domains: ['i.ytimg.com'] }`. `vitest.config.ts` uses `getViteConfig` from `astro/config`.
- [ ] **Step 5:** Run `npx vitest run` → PASS, and `npm run build` → exit 0.
- [ ] **Step 6: Commit** `chore: scaffold Astro project with single domain setting`.

---

### Task 2: Forbidden-name and EXIF guard

**Files:**
- Create: `scripts/__init__.py`, `scripts/check_forbidden.py`, `scripts/tests/__init__.py`, `scripts/tests/test_check_forbidden.py`, `.forbidden-words` (git-ignored, local only)

**Interfaces:**
- Produces: `check_forbidden.py [--repo PATH] [--words PATH]`; exit 0 clean, 1 on match, 2 if the words file is missing or empty (fail closed). Functions: `load_words(path) -> list[str]`, `normalise(text: str) -> str` (casefold with Turkish `İ/I` → `i/ı` handling, strip diacritics via NFD, collapse spaces/dots/dashes), `scan_repo(repo: Path, words) -> list[Finding]` where `Finding = (location: str, kind: str)`; kinds `text`, `filename`, `commit`, `exif`, `zip`.
- Scans: `git ls-files --cached --others --exclude-standard` (text content and file names), `git log --format=%B` on the current branch, every `.jpg/.jpeg/.png` for any EXIF block (any EXIF at all is a finding) and for words in raw bytes, every `.zip` member name, text member and image EXIF. Never prints the matched word, only location and kind.

- [ ] **Step 1: Write failing tests** (temp git repo built in `setUp`): clean repo → exit 0; word in a `.yaml` file → 1 with location `content/x.yaml:3`; word in uppercase Turkish spelling and with spaces replaced by dots still matches; word in a commit message → 1 kind `commit`; JPEG saved with an EXIF `Artist` tag → 1 kind `exif`; zip containing such a JPEG → 1 kind `zip`; missing words file → 2; output never contains the word.
- [ ] **Step 2:** Run `python -I -m unittest discover -s scripts/tests -t .` → FAIL.
- [ ] **Step 3:** Implement `scripts/check_forbidden.py`.
- [ ] **Step 4:** Run the tests → PASS.
- [ ] **Step 5:** Create `.forbidden-words` from `../mitAllesSocialMedia/CLAUDE.md` (the old band name, plus any covered-artist names listed there). Do not echo the file or the name in any output. Confirm `git check-ignore .forbidden-words` prints the path. Add a local `.git/hooks/pre-push` that runs `python -I scripts/check_forbidden.py`.
- [ ] **Step 6:** `npm run check:forbidden` → exit 0. Commit `chore: add forbidden-name and EXIF guard`.

---

### Task 3: Content schemas, loaders and seed files

**Files:**
- Create: `src/lib/content.ts`, `content/concerts.yaml`, `content/videos.yaml`, `content/site.tr.yaml`, `content/site.de.yaml`, `content/legal.yaml`
- Test: `tests/content.test.ts`, `tests/fixtures/content/*.yaml`

**Interfaces:**
- Produces (all exported from `src/lib/content.ts`):
  - `type Lang = 'tr' | 'de'`
  - `class ContentError extends Error` with message `<file>: <path>: <hint>`
  - `ConcertSchema` → `Concert = { date: string /*YYYY-MM-DD, real calendar date*/; time?: string /*HH:MM 00-23:00-59*/; title?: string; venue?: string; city?: string; pretix_url?: string /*https, normalised to end with '/'*/; door_sales: boolean /*default false*/; price_note?: { tr: string; de: string } }`
  - `VideoSchema` → `Video = { id: string /*11 chars [A-Za-z0-9_-]*/; title: { tr: string; de: string } }`; `id` input may be a bare ID or a `youtube.com/watch?v=`, `youtu.be/`, or `youtube.com/shorts/` URL, transformed to the ID.
  - `StringsSchema` → `Strings` with exactly these keys (all strings unless noted):
    `meta{title,description}`, `nav{concerts,about,photos,videos,booking,language_label,other_language}`, `hero{tag,photo_alt}`, `concerts{heading,empty_title,empty_text,instagram_button,buy_button,buy_loading,door_sales_note,door_only,past_heading}`, `about{heading,bio,members: {name,role}[] (length 5)}`, `photos{heading,photo_alt,credit,close,previous,next}`, `videos{heading,play}`, `booking{heading,text,press_download,press_bio_heading,press_bio,copy,copied,contact_button}`, `footer{impressum,datenschutz,photo_credit}`, `legal{notice?}`
  - `Legal = { name: string; street: string; postal_city: string; email: string }`
  - `loadConcerts(file = 'content/concerts.yaml'): Concert[]`, `loadVideos(file = 'content/videos.yaml'): Video[]`, `loadStrings(lang: Lang, dir = 'content'): Strings`, `loadLegal(file = 'content/legal.yaml'): Legal`
- Parse with `yaml`'s default (1.2 core) schema; use `.strict()` objects so unknown or misspelled keys fail.

- [ ] **Step 1: Write failing tests** in `tests/content.test.ts`:
  - real `content/` files load without error; both `loadStrings('tr')` and `loadStrings('de')` succeed (same schema, so a key missing in one file fails).
  - `date: 21.11.2026` → `ContentError` whose message contains `concerts.yaml`, `[0].date` and `YYYY-MM-DD`; `date: 2026-02-30` → error.
  - `time: 20.00` and `time: 25:00` → error mentioning `HH:MM`; `time: "20:00"` OK.
  - `door_sales: yes` → error containing `true or false`.
  - `pretix_url: pretix.eu/mitalles/x` → error containing `https://`; `https://pretix.eu/mitalles/x` → `'https://pretix.eu/mitalles/x/'`.
  - misspelled key `venu:` → error naming `venu`.
  - video `id: https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10` → `'dQw4w9WgXcQ'`; `https://youtu.be/dQw4w9WgXcQ` same; `id: abc` → error.
  - no file under `content/` contains `—` or ` – `.
- [ ] **Step 2:** `npx vitest run tests/content.test.ts` → FAIL.
- [ ] **Step 3:** Implement `src/lib/content.ts`. Map zod issues to `ContentError` with a plain-English hint per field.
- [ ] **Step 4:** Write the seed files. Each starts with an English comment block explaining every field with one example.
  - `concerts.yaml`: `2026-07-04` with `title: Parti Mit Alles` and no venue/city (never add the location); `2026-09-12` and `2026-11-21` with `venue: TIMBALES Blaustern`, `city: Stuttgart`. No times (unknown).
  - `videos.yaml`: empty list `[]` for now (filled in Task 10).
  - `site.tr.yaml` / `site.de.yaml`: TR bio verbatim from spec 5.3; fixed microcopy from spec 5.1 (`Heute: Türkçe Rock`, `Izgara ısınıyor.`, `Tarih yakında...`, `BİLET AL · MIT ALLES, BİTTE`, `Geçmiş konserler` / `Vergangene Konzerte`, `Biletler kapıda`). Instruments TR: Vokal, Solo gitar, Ritim gitar, Bas gitar, Davul; DE: Gesang, Leadgitarre, Rhythmusgitarre, Bass, Schlagzeug. Draft the German bio and German microcopy in the same tone and length; Nr.5 `booking.text` and `press_bio` drafts stay plain and serious and use only known facts. Run `ig-human` on all new copy, then show the drafts to the user in Turkish and ask for missing facts (for example set length, what gear they bring) instead of inventing them. Apply their edits.
  - `legal.yaml`: every value `TODO-IMPRESSUM`, except `email: mitallesband@gmail.com`.
- [ ] **Step 5:** `npx vitest run` → PASS.
- [ ] **Step 6: Commit** `feat: add validated content files and loaders`.

---

### Task 4: Next-concert selection

**Files:**
- Create: `src/lib/concerts.ts`
- Test: `tests/concerts.test.ts`

**Interfaces:**
- Consumes: `Concert`, `Lang` from Task 3.
- Produces: `berlinToday(now: Date): string` (`YYYY-MM-DD` in `Europe/Berlin`, via `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' })`); `splitConcerts(concerts: Concert[], now: Date): { next: Concert | null; past: Concert[] }` (next = earliest with `date >= today`; past = `date < today`, newest first; input order irrelevant); `formatConcertDate(date: string, lang: Lang): string` → `'Cumartesi, 21.11.2026'` / `'Samstag, 21.11.2026'` (format the date at UTC noon to avoid day shifts).

- [ ] **Step 1: Write failing tests:**
  - `berlinToday(new Date('2026-11-21T22:30:00Z'))` → `'2026-11-21'`; `'2026-11-21T23:30:00Z'` → `'2026-11-22'`; summer: `'2026-07-04T21:30:00Z'` → `'2026-07-04'`, `'2026-07-04T22:30:00Z'` → `'2026-07-05'`.
  - concerts on 2026-11-21 and 2027-03-01 (unsorted), now `2026-11-21T22:30:00Z` → `next.date === '2026-11-21'`; now `2026-11-21T23:30:00Z` → `next.date === '2027-03-01'` and `past[0].date === '2026-11-21'`.
  - only past concerts → `next === null`, `past` dates `['2026-11-21','2026-09-12','2026-07-04']`.
  - empty list → `{ next: null, past: [] }`.
  - `formatConcertDate('2026-11-21','tr')` → `'Cumartesi, 21.11.2026'`; `'de'` → `'Samstag, 21.11.2026'`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat: select next and past concerts in Berlin time`.

---

### Task 5: Photo pipeline and photo selection

**Files:**
- Create: `scripts/prepare_photos.py`, `scripts/tests/test_prepare_photos.py`, `src/assets/photos/hero/hero.jpg`, `src/assets/photos/gallery/2026-11-21-NN.jpg`, `public/press/mit-alles-press.zip`

**Interfaces:**
- Produces: `prepare(src: Path, dst: Path, long_edge: int, quality: int = 85) -> None` (apply `ImageOps.exif_transpose`, convert to RGB, downscale so the long edge ≤ `long_edge`, save JPEG without EXIF, keep the ICC profile); `contact_sheet(paths: list[Path], out: Path, thumb: int = 220, cols: int = 6) -> None` (numbered tiles); `make_press_zip(photos: list[Path], credits: str, out: Path) -> None` (photos + `CREDITS.txt`). CLI subcommands `sheet`, `web`, `press`.
- Sizes: gallery and hero long edge 2400; press long edge 3000.

- [ ] **Step 1: Write failing tests** with synthetic images: a 4000×3000 JPEG with EXIF orientation 6 and an `Artist` tag → output is 1800×2400 (rotated), has no EXIF; a small image is not upscaled; the press zip contains the photos and `CREDITS.txt` with `Esra` and `@framedbyesra`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Build contact sheets of `data/21.11 Fotoğraf/` into the scratchpad (several sheets, ~24 tiles each) and view them. Pick 1 hero (wide, stage, strong at phone width), 12–16 gallery and 6 press photos, faces visible, all five members across the set. Also check each pick for any visible old band name (banner, drum head, shirt) and drop those. Use `12.09 Fotoğraf/` only if colour can be fixed. Show the user one contact sheet of the picks and get their OK.
- [ ] **Step 6:** Export with `web` and `press`. `CREDITS.txt` (permission confirmed by the band on 2026-12-13): "Photos: Esra (Instagram @framedbyesra). Venues and organisers may use these photos to promote Mit Alles concerts. Please credit the photographer as 'Photo: Esra (@framedbyesra)'." Check zip size ≤ 20 MB.
- [ ] **Step 7:** `npm run check:forbidden` → exit 0. Commit `feat: add band photos and press kit` (do not commit the contact sheets).

---

### Task 6: Layout, design tokens, top bar, hero, footer

**Files:**
- Create: `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/components/{TopBar,Hero,SectionHeading,MenuRow,Footer,HomePage}.astro`, `src/pages/index.astro`, `src/pages/de/index.astro`
- Test: `tests/layout.test.ts` (runs against `dist/` after `npm run build`; skip with a clear message if `dist/` is missing)

**Interfaces:**
- Consumes: `loadStrings`, `Lang`, `withBase`.
- Produces: `BaseLayout` props `{ lang: Lang; title: string; description: string; path: string /*route without base, e.g. '/' or '/impressum/'*/; alternatePath: string }`; `HomePage` props `{ lang: Lang }` (renders all sections; later tasks add their component here); `SectionHeading` props `{ nr: number; title: string; id: string }`; `MenuRow` props `{ left: string; right?: string; href?: string }` with a dotted leader.
- `BaseLayout`: `<html lang>`, canonical, `hreflang` `tr`, `de`, `x-default` (→ tr) as absolute URLs from `Astro.site` + base, imports `@fontsource-variable/montserrat/wght.css` and `global.css`, meta description, OG tags (image `og.jpg` added in Task 11).
- `TopBar`: red bar, small white logo (copy `../mitAllesSocialMedia/cikti/logo/logo_beyaz.png` to `src/assets/logo-white.png`), `MIT ALLES · STUTTGART`, `TR | DE` switch with `aria-current` on the active language.
- `Hero`: hero photo with `<Picture>` (avif/webp, widths 480/800/1200/1600, `loading="eager"`, `fetchpriority="high"`), tilted yellow sticker `hero.tag`. At ≥ 900px: photo left half, right half is a black menu board with `MenuRow`s Nr.1–Nr.5 linking to the anchors. Below 900px the board is hidden.
- `Footer`: black; Instagram, YouTube, TikTok links; Impressum, Datenschutz (localized routes); photo credit.

- [ ] **Step 1: Write failing tests** in `tests/layout.test.ts`: `dist/index.html` has `<html lang="tr"`; `dist/de/index.html` has `lang="de"`; both contain `hreflang="tr"`, `hreflang="de"`, `hreflang="x-default"`; `dist/` contains a `montserrat` `latin-ext` woff2 file; no `<script src="http` in either page.
- [ ] **Step 2:** `npm run build && npx vitest run tests/layout.test.ts` → FAIL.
- [ ] **Step 3:** Implement the files above. Mobile first, plain CSS custom properties for the palette.
- [ ] **Step 4:** Build and test → PASS. Run `npm run dev`, check at 375px and 1280px in the browser.
- [ ] **Step 5: Commit** `feat: add layout, top bar, hero and footer`.

---

### Task 7: Nr.1 concerts and click-to-load pretix

**Files:**
- Create: `src/components/NextConcert.astro`, `src/components/PastConcerts.astro`, `src/scripts/pretix.ts`
- Modify: `src/components/HomePage.astro`
- Test: `tests/pretix.test.ts` (`// @vitest-environment jsdom`), `tests/concerts-render.test.ts` (Astro Container API from `astro/container`)

**Interfaces:**
- Consumes: `loadConcerts`, `splitConcerts`, `formatConcertDate`, `Strings`, `MenuRow`, `SectionHeading`.
- Produces: `NextConcert` props `{ concert: Concert | null; lang: Lang; strings: Strings }`; `PastConcerts` props `{ concerts: Concert[]; lang: Lang; strings: Strings }`; `initPretixButtons(root?: ParentNode, opts?: { timeoutMs?: number /*default 8000*/ }): void`; `loadPretix(eventUrl: string, lang: Lang): Promise<void>` (memoized per page).
- Buy button markup: `<a class="buy" href={pretix_url} data-pretix-event={pretix_url} data-lang={lang}>`. Script src: `${new URL(url).origin}/widget/v1.${lang}.js`; CSS: `${url}widget/v1.css`. Wait for `window.pretixWidgetCallback`, then `window.PretixWidget.open(url)`. While loading: `aria-busy="true"` and `concerts.buy_loading` text. On script `error` or timeout: `location.assign(url)`.
- Render rules: `next === null` → board with `empty_title`, `empty_text`, Instagram button, no `data-pretix-event` anywhere. With concert: formatted date, time (if set), venue, city (if set), `price_note[lang]`; buy button if `pretix_url`; `door_sales_note` if `door_sales` and `pretix_url`; `door_only` if `door_sales` and no `pretix_url`. Past rows: left = `DD.MM.YYYY`, right = `[title, venue + ', ' + city].filter(Boolean).join(' · ')`.

- [ ] **Step 1: Write failing tests.**
  - `pretix.test.ts`: two clicks before load → exactly one `<script>` with src `https://pretix.eu/widget/v1.de.js` and one `<link>` with href `https://pretix.eu/mitalles/test/widget/v1.css`; firing `window.pretixWidgetCallback` with a stub `PretixWidget.open` → called with `'https://pretix.eu/mitalles/test/'`; dispatching `error` on the script → `location.assign` called with the URL; fake timers past 8000 ms without callback → `location.assign` called; nothing is injected before a click.
  - `concerts-render.test.ts`: `next: null` → contains `Izgara ısınıyor.` and `instagram.com/mitallesband`, no `data-pretix-event`; concert with `pretix_url` → `data-pretix-event="https://pretix.eu/mitalles/test/"` and `BİLET AL · MIT ALLES, BİTTE`; `door_sales: true` without URL → `Biletler kapıda`, no buy link; past `Parti Mit Alles` row contains no `,`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement and add both to `HomePage` under `SectionHeading nr={1} id="concerts"`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Check `https://pretix.eu/widget/v1.tr.js` returns 200 (web-fetch agent or `curl -sI`). If not, map `tr` to `en` in `loadPretix` and adjust the test.
- [ ] **Step 6: Commit** `feat: add concert board with click-to-load pretix`.

---

### Task 8: Nr.2 about and Nr.5 booking

**Files:**
- Create: `src/components/About.astro`, `src/components/Booking.astro`, `src/scripts/copy-text.ts`
- Modify: `src/components/HomePage.astro`
- Test: `tests/sections-render.test.ts`

**Interfaces:**
- Consumes: `Strings` (both languages for the press bios), `MenuRow`, `withBase`.
- Produces: `About` props `{ strings: Strings }`; `Booking` props `{ strings: Strings; stringsTr: Strings; stringsDe: Strings }`; `initCopyButtons(root?: ParentNode): void` binding `button[data-copy-target]` (Clipboard API, fallback: select the `<textarea readonly>`; button text switches to `booking.copied` for 2 s).
- Booking: plain tone, no jokes; press zip link `withBase('/press/mit-alles-press.zip')` with `download`; TR and DE press bios each in a labelled read-only textarea with a copy button; contact button `mailto:mitallesband@gmail.com`.

- [ ] **Step 1: Write failing tests:** About renders 5 member rows with `Murat` and the role string; Booking contains `href="mailto:mitallesband@gmail.com"`, a link ending `press/mit-alles-press.zip`, and both press bios.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (Nr.2 `id="about"`, Nr.5 `id="booking"`). **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat: add about and booking sections`.

---

### Task 9: Nr.3 gallery and lightbox

**Files:**
- Create: `src/components/Gallery.astro`, `src/scripts/lightbox.ts`, `src/lib/lightbox-index.ts`
- Modify: `src/components/HomePage.astro`
- Test: `tests/lightbox-index.test.ts`

**Interfaces:**
- Produces: `stepIndex(current: number, delta: -1 | 1, count: number): number` (wraps around); `initLightbox(root?: ParentNode): void`.
- Gallery: `import.meta.glob('/src/assets/photos/gallery/*.{jpg,jpeg,JPG}', { eager: true })`, sorted by file name. 2-column grid, `<Image>` thumbnails (width 600, lazy), each wrapped in `<a href={fullSizeUrl} data-lightbox>` (full size via `getImage`, width 1600, webp) so no-JS opens the image. Alt: `` `${photos.photo_alt} (${i+1}/${n})` ``. Caption under the grid: `photos.credit` linking to `https://www.instagram.com/framedbyesra/`.
- Lightbox: native `<dialog>` with image, close/prev/next buttons labelled from strings; ArrowLeft/ArrowRight, Esc (native), horizontal swipe ≥ 50 px; focus returns to the opened thumbnail on close.

- [ ] **Step 1: Write failing tests:** `stepIndex(0,-1,5)` → 4, `stepIndex(4,1,5)` → 0, `stepIndex(2,1,5)` → 3.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** In the browser (Chrome tools) at 375px: open a photo, swipe/arrow through, Esc closes, focus returns. Check with JS disabled that the link opens the image.
- [ ] **Step 6: Commit** `feat: add photo gallery with lightbox`.

---

### Task 10: Nr.4 videos with click-to-load facade

**Files:**
- Create: `src/components/Videos.astro`, `src/scripts/youtube-facade.ts`
- Modify: `src/components/HomePage.astro`, `content/videos.yaml`
- Test: `tests/youtube-facade.test.ts` (jsdom)

**Interfaces:**
- Consumes: `loadVideos`, `Video`.
- Produces: `initYoutubeFacades(root?: ParentNode): void`. Markup per video: `<a class="yt" href="https://www.youtube.com/watch?v={id}" data-yt-id={id} data-yt-title={title}>` containing an `<Image src="https://i.ytimg.com/vi/{id}/hqdefault.jpg" inferSize>` (downloaded at build, served locally) and a play label `videos.play`. Click → replace with `<iframe src="https://www.youtube-nocookie.com/embed/{id}?autoplay=1" title={title} allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy">` in a 16:9 box. Section hidden when the list is empty.

- [ ] **Step 1: Write failing tests:** click on a facade → one iframe whose src starts with `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ` and has the title; no iframe before the click; default navigation prevented.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (Nr.4 `id="videos"`). **Step 4:** Run → PASS.
- [ ] **Step 5:** List the channel's videos with the web-fetch agent (`https://www.youtube.com/@mitallesband/videos`). Propose 4–6 to the user with our own short TR/DE titles (never copy YouTube titles, never name original artists, say which night only if the user confirms it). Write the approved list to `videos.yaml`.
- [ ] **Step 6:** `npm run build` → exit 0 (thumbnails fetched). `npm run check:forbidden` → 0. Commit `feat: add video section with click-to-load facade`.

---

### Task 11: Legal pages, favicon, Open Graph image

**Files:**
- Create: `src/components/ImpressumContent.astro`, `src/components/DatenschutzContent.astro`, `src/pages/impressum.astro`, `src/pages/datenschutz.astro`, `src/pages/de/impressum.astro`, `src/pages/de/datenschutz.astro`, `scripts/make_brand_images.py`, `scripts/check-impressum.mjs`, `public/og.jpg`, `public/favicon.ico`, `public/favicon.png`, `public/apple-touch-icon.png`
- Test: `tests/legal.test.ts`

**Interfaces:**
- Consumes: `loadLegal`, `BaseLayout`.
- Produces: `findPlaceholders(legal: Legal): string[]` exported from `scripts/check-impressum.mjs` (keys whose value contains `TODO-IMPRESSUM`); CLI exits 1 listing those keys. `make_brand_images.py favicon|og`.
- Legal text is German on all four routes; the TR routes add `legal.notice` (one Turkish sentence saying the legally binding text is German). Impressum per §5 DDG from `legal.yaml`. Datenschutz sections: controller (from `legal.yaml`), GitHub Pages hosting and server logs, pretix (loaded only after pressing the buy button), YouTube (nocookie, only after click), external links (Instagram, YouTube, TikTok), no cookies, no analytics, rights of data subjects. Plain tone. Tell the user this is a draft, not legal advice.
- Favicon: square crop of `../mitAllesSocialMedia/logo01.jpeg` (resize only, no redrawing) at 32, 180, 512. OG: 1200×630 JPEG, hero photo cover-cropped with `logo_beyaz.png` placed bottom-left; wire into `BaseLayout` (`og:image` absolute URL).

- [ ] **Step 1: Write failing tests:** `findPlaceholders` on the seed file → `['name','street','postal_city']`; on a filled object → `[]`; after build, `dist/impressum/index.html` and `dist/de/impressum/index.html` exist and contain `mitallesband@gmail.com`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement pages, check script and brand images (view the 512 favicon and the OG image small before committing). **Step 4:** Run → PASS. `npm run check:launch` → exit 1 listing the three keys (expected until the user gives the data).
- [ ] **Step 5: Commit** `feat: add legal pages, favicon and OG image`.

---

### Task 12: Dist checks, CI deploy workflow, README

**Files:**
- Create: `scripts/check-dist.mjs`, `.github/workflows/deploy.yml`, `README.md`
- Test: `tests/check-dist.test.ts`, `tests/fixtures/dist-ok/`, `tests/fixtures/dist-bad/`

**Interfaces:**
- Produces: `findBrokenLinks(distDir: string, base: string): string[]` (every `href`/`src`/`srcset` starting with `/` must start with `base` and map to a file or `dir/index.html` in `dist`; return `file: url` entries); `findThirdPartyLoads(distDir: string): string[]` (any `<script src>`, `<link href>`, `<img src/srcset>`, `<iframe src>`, `<source srcset>` or CSS `url()` with an absolute `http(s)` URL is a finding; plain `<a href>` is allowed). CLI `node scripts/check-dist.mjs dist` reads the base from `site.config.mjs` and exits 1 on any finding.
- Workflow `deploy.yml`: triggers `push` to `main`, `schedule: cron '15 23 * * *'` (00:15 CET / 01:15 CEST), `workflow_dispatch`. Job `build`: checkout, `actions/setup-node` with `.nvmrc` and npm cache, `npm ci`, `npm test`, `npm run build`, `npm run check:dist`, `npm run check:launch`, `actions/upload-pages-artifact` (`dist`). Job `deploy`: `actions/deploy-pages`, permissions `pages: write`, `id-token: write`, concurrency group `pages`. A failed step leaves the previous version live.

- [ ] **Step 1: Write failing tests:** `dist-ok` fixture (base `/onlineMitAlles/`) → both functions return `[]`; `dist-bad` with `href="/de/"` (missing base), a missing image, `<script src="https://pretix.eu/...">` and `<img src="https://i.ytimg.com/...">` → each reported.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; `npm run build && npm run check:dist` → exit 0 on the real site.
- [ ] **Step 5:** Write `README.md` (English): run locally; content files and every field; adding a concert in the GitHub web editor (pencil → edit → commit, what a failed build looks like and that the old site stays up); adding photos; changing videos; domain switch (set `CUSTOM_DOMAIN`, add `public/CNAME`, DNS: four `A` records to GitHub Pages IPs and `www` `CNAME` to `beyzaap7.github.io`, enable HTTPS); pretix setup for the band (organiser account, event, payment provider, price, capacity, test mode first, pretixSCAN at the door, door sales via pretixPOS or manual entries so capacity stays right); the pre-push forbidden check. Leave `<!-- screenshot -->` markers where screenshots go (added in Task 13). Run `ig-human` on the README's band-facing parts.
- [ ] **Step 6: Commit** `ci: add dist checks, Pages deploy workflow and README`.

---

### Task 13: Pre-launch review and first push

**Files:**
- Modify: whatever the reviews flag; `README.md` (screenshots)

- [ ] **Step 1:** Run the 21st `check` tool on all components, styles and scripts; fix what applies without changing the visual direction.
- [ ] **Step 2:** Run the `design:accessibility-review` skill on the built TR and DE pages (contrast of red/yellow/cream, focus order, lightbox and facade keyboard use, touch targets ≥ 44 px, alt texts). Fix findings.
- [ ] **Step 3:** Size check on `dist`: the largest hero candidate ≤ 300 KB, total JS ≤ 15 KB, no request to another origin on load (`npm run check:dist`). Look at the TR page at 375px and 1280px once more against spec 5.1/5.2.
- [ ] **Step 4:** `npm test`, `npm run build`, `npm run check:dist`, `npm run check:forbidden` → all exit 0. Grep copy for `—`.
- [ ] **Step 5:** Ask the user to create an empty public repository `beyzaap7/onlineMitAlles` on github.com and set Pages source to "GitHub Actions". Ask before pushing. Then merge `site-v1` into `main` (superpowers:finishing-a-development-branch), add the remote, `git push -u origin main`. The deploy job fails at `check:launch` until the Impressum data is in; that is intended.
- [ ] **Step 6:** Take the README screenshots of the GitHub web editor flow, add them under `docs/readme/`, commit `docs: add README screenshots`, push after the forbidden check.
- [ ] **Step 7:** Tell the user what is still open: Impressum data, pretix account and test event, domain purchase.
