# Mit Alles website: design

Date: 2026-12-13
Status: approved by the user on 2026-12-13. Amended 2026-12-14 by `2026-12-14-contact-form-design.md` (Nr.5 removed, contact form added).

## 1. Intent

Mit Alles is a small Turkish rock band in Stuttgart: five people who moved from Turkey to Germany. They mostly play Turkish rock covers and have their own songs coming up. The name is the "Döner mit alles" joke, and the logo is a line drawing of a döner chef playing an electric guitar.

The website has two readers:

1. **Fans** who tap the link in the Instagram bio (@mitallesband). Mostly on phones. They want to know when the next concert is and buy a ticket.
2. **Venues and organisers** the band contacts to get booked. The band sends them the link as a calling card. They want to see quickly who the band is, what it sounds like and looks like on stage, and how to reach them.

Ticket sales for the next concert will move online. Until now, tickets were only sold at the door. Next time, people buy on the site and get a QR code, the band scans it at the door, and door sales continue for people without a ticket.

The band must be able to update the site without a developer: the user will usually ask Claude, but sometimes a bandmate with no coding knowledge has to change a date or a link.

## 2. Goals, non-goals, anti-goals

**Goals**
- One page that introduces the band in Turkish and German, with real concert photos, YouTube videos, links to Instagram, YouTube and TikTok, and a booking contact.
- A "next concert" block that shows a ticket button when a concert with a pretix shop exists, and a "coming soon, follow us on Instagram" state otherwise.
- Ticket sales through an embedded pretix widget, so buyers stay on the site.
- Content (concerts, texts, video list, photos) lives in plain files that a non-coder can edit in the GitHub web editor.
- Fast on a phone over a mobile connection.
- German legal pages (Impressum, Datenschutzerklärung).

**Non-goals (for now)**
- Merch shop (T-shirts, picks, mugs). Possible later; the layout must leave room for an extra "Nr.6" section, nothing more.
- English version.
- Analytics, newsletter, comments, CMS admin panel, user accounts.
- Our own payment or QR system.

**Anti-goals (would count as failure even if it works)**
- The site looks or reads AI-made or template-made: gradient blobs, glassmorphism, generic icon grids, stock or AI-generated images, emoji, buzzword copy ("unleash", "experience the magic"), em dashes in copy.
- The old band name appears anywhere (code, content, metadata, alt text, EXIF, YouTube titles copied into `videos.yaml`, commit messages). Claude knows the name from the social-media project and checks for it locally before every push; the name itself is never written into this repository.
- The original artists of covered songs are named.
- A bandmate breaks the live site by mistyping a date.
- A broken ticket flow on concert night.

## 3. Constraints

- **Language rule:** all code, file names, comments, README and commit messages in English. Site content is Turkish and German. Conversation with the user is in Turkish.
- **Germany / GDPR:** Impressum (§5 DDG) and Datenschutzerklärung required. No third-party requests before consent: fonts are self-hosted, YouTube loads only after a click (youtube-nocookie), the pretix widget loads only on pages or states where a ticket button is shown. No cookies of our own, so no cookie banner.
- **Hosting:** GitHub repository, deployed by GitHub Actions to GitHub Pages. Free GitHub Pages needs a public repository.
- **Domain:** not bought yet. Working assumption `onlinemitalles.com`, final within days. Until then the site runs at the GitHub Pages URL. The domain must be a single setting.
- **Machine:** Windows 11, Node.js LTS (v26) installed today, Git with Git Credential Manager, no `gh` CLI.
- **Assets** come from `C:\Users\egeme\Desktop\mitAllesSocialMedia` (read-only):
  - Photos: `data/21.11 Fotoğraf/` (78 photos, strongest night), `data/12.09 Fotoğraf/` (stage light very blue, weaker).
  - Logo: `logo01.jpeg` (black on white, with frame), `cikti/logo/logo_beyaz.png` (white, transparent).
  - Font: Montserrat (OFL), `cikti/fontlar/`.
  - Venue of past concerts: TIMBALES Blaustern, Stuttgart.
- Links: Instagram https://www.instagram.com/mitallesband/, YouTube https://www.youtube.com/@mitallesband, TikTok https://www.tiktok.com/@mitallesband. Booking e-mail: mitallesband@gmail.com.
- Members: Murat (vocals), Yılmaz (lead guitar), Egemen (rhythm guitar), Gökhan (bass), Eril (drums).
- Photos were taken by Esra (Instagram @framedbyesra). Credit her on the site (gallery caption and footer) and in the press zip (`CREDITS.txt`). Confirmed on 2026-12-13: venues may reuse the press photos with credit, and Esra wants to be credited visibly.
- GitHub account: `beyzaap7`. Repository: `beyzaap7/onlineMitAlles`. Commits use the GitHub noreply address.
- Impressum name and address: not decided yet. Build with clearly marked placeholders; the site cannot go public until real data is filled in. The Impressum is publicly visible, so the band may use a c/o or Impressum service address instead of a home address.
- pretix: no account yet. The band creates it later; build against a placeholder event URL and test with a pretix test-mode event before the first real sale.
- Next concert date: unknown.

## 4. Approaches considered

### Ticketing (decided: pretix)
- **A. Embedded hosted ticketing, pretix (picked).** pretix is a German company and GDPR-friendly. It sells inside the site through its widget, e-mails QR tickets, and offers the free pretixSCAN app for check-in with duplicate detection. Door sales can be entered into the same event so capacity holds. It also handles invoices, refunds and e-mails. Cost is a per-ticket fee plus the payment fee.
- **B. Ticket Tailor or Eventbrite.** The same model. Ticket Tailor is cheap; Eventbrite is more expensive and more branded. Both fit the German market and the German language less well.
- **C. Self-built (Stripe + our own QR + scanner page).** No platform fee, but we would own refunds, invoices, e-mail delivery, fraud and duplicate checks and offline scanning at the door. Too risky for a single concert night.

The user picked A.

### Site technology (decided: Astro)
- **Plain HTML/CSS.** The simplest option, but two languages mean duplicated pages, and image resizing is manual.
- **Astro (picked).** It outputs plain static HTML with no JavaScript unless needed. It has built-in i18n routing and built-in image optimisation, and its content collections give schema validation, so a typo fails the build instead of breaking the live site. Embedding the pretix widget is trivial. It deploys free to GitHub Pages.
- **Next.js / React.** Too heavy for one page, and some features need a server.
- **Squarespace / Wix / WordPress.** Easy editing, but a monthly fee, a template look and no repository.

The user accepted Astro after the explanation.

### Content editing (decided: files in the repository)
YAML files edited through the GitHub web UI (pencil, edit, commit). The user rejected the option of an admin panel or CMS.

### Visual direction (decided: "Imbiss menu board")
Three phone mockups were shown: A, an Imbiss (döner shop) menu board; B, a photocopied gig flyer; C, a dark stage. The user picked **A**.

## 5. What the user decided about the build

### 5.1 Page structure (single page, mobile first)

Mockup: `.superpowers/brainstorm/*/content/layout-imbiss.html`. This file is not committed; the description below is the reference.

```
[red bar]  logo · MIT ALLES · STUTTGART                    TR | DE
[hero]     full-width stage photo, yellow tilted tag "Heute: Türkçe Rock"
Nr.1  SIRADAKİ KONSER / NÄCHSTES KONZERT
      no concert:  black board "Izgara ısınıyor." + "Tarih yakında..." + Instagram button
      concert:     black board with date, time, venue, city + red button
                   "BİLET AL · MIT ALLES, BİTTE" opening the pretix widget
                   + note that door sales also exist (if set for that concert)
      below, always: "Geçmiş konserler / Vergangene Konzerte" as dotted menu rows
                   (date ........ venue, city), newest first
Nr.2  BİZ KİMİZ / WER WIR SIND
      short humorous bio + members as dotted menu rows (name ........ instrument)
Nr.3  FOTOĞRAFLAR / FOTOS
      2-column grid, tap to open full-size with swipe/arrow navigation
Nr.4  VİDEOLAR / VIDEOS
      YouTube facades (thumbnail + play), real iframe only after click
Nr.5  FÜR VERANSTALTER · MEKÂNLAR İÇİN
      serious short paragraph, press photo download (zip), copyable short bio TR/DE,
      booking button mailto:mitallesband@gmail.com
[black footer]  Instagram · YouTube · TikTok   |   Impressum · Datenschutz
```

On desktop, the hero photo takes the left half and the Nr.1–Nr.5 menu sits on the right like a menu board. Tapping a row scrolls to its section.

### 5.2 Visual language
- Palette from the mockup: cream `#f3ead7` background, red `#c8281e`, yellow `#f6c21c`, ink `#1b1b1b`, light cream `#fff6dc`.
- Headings in Montserrat Black, uppercase, letter-spaced. Section numbers "Nr.X" in red. Dotted menu-row separators. A tilted yellow sticker tag. Black "menu board" panels.
- Logo: the band's own line drawing. Never redraw it or generate a new one.
- Photos: only real band photos. No filters beyond light colour correction.
- Microcopy may carry döner jokes ("Mit alles, bitte", "Izgara ısınıyor"), but Nr.5 and the legal pages stay plain and serious.

### 5.3 Copy
Turkish bio, approved in tone:

> Mit Alles, Türkiye'den Almanya'ya taşınmış ve burada da susmayan beş kişi. Grubu müziği seven insanları bir araya getirmek, bir de açıkçası eğlenmek için kurduk. Sahnede çoğunlukla Türkçe rock cover'ları çalıyoruz. Siz de eşlik ediyorsunuz, genelde bizden yüksek sesle. Kendi bestelerimiz de var. Onlar da sıradaki konserlerde sizinle ilk kez tanışacak.

A one-line reference to the name (döner "mit alles") may be added. The German version keeps the same tone and length. All copy goes through a de-slop pass: no em dashes, no AI stock phrases. Claude drafts the venue text and asks the user for missing facts; no invented facts such as a founding year, follower counts or past venues beyond what is known.

### 5.4 Content files (editable by a non-coder)
```
content/concerts.yaml    list of concerts: date, time, venue, city, pretix shop/event URL,
                         door sales yes/no, optional price note
content/videos.yaml      ordered list of YouTube video IDs + titles (TR/DE)
content/site.tr.yaml     all Turkish UI strings and texts
content/site.de.yaml     all German UI strings and texts
src/assets/photos/gallery/   gallery photos (drop a .jpg in to add one)
src/assets/photos/hero/      hero photo
public/press/mit-alles-press.zip   press photos for venues
```
Each YAML file starts with a short English comment block explaining every field, with one example. The schema is validated at build time. A bad value fails the GitHub Actions build, and the previous version stays live.

### 5.5 Concert logic
- The "next concert" is the earliest concert whose date is today or later (Europe/Berlin).
- With none, the block shows the coming-soon state.
- A concert without a pretix URL shows date and venue but no buy button ("Biletler kapıda" when door sales are set).
- Concerts whose date has passed move automatically to the "past concerts" list (newest first, no ticket button). Nobody deletes them. The list is proof of live experience for venues.
- Seed `concerts.yaml` with the known past nights: 12.09.2026 and 21.11.2026 at TIMBALES Blaustern, Stuttgart, and 04.07.2026 listed as "Parti Mit Alles" with no venue or city shown (it was in the garden of the band's rehearsal studio; never show that location). The venue/city fields are therefore optional in the schema.
- Because the site is static, a scheduled GitHub Actions run rebuilds it daily (shortly after midnight Berlin time), so a past concert disappears without anyone touching it.

### 5.6 Ticketing with pretix
- The pretix widget script and CSS load only after the visitor presses the buy button (Claude's call, for GDPR: opening the page contacts no third party). The button shows a short loading state, then the widget opens. A plain link to the pretix shop is the no-JavaScript fallback. The Datenschutz text describes pretix as loaded on click.
- Out of scope for code, but documented in the README for the band: creating the pretix organiser account and event, connecting a payment provider, ticket price and capacity, the pretixSCAN app for the door, and recording door sales (pretixPOS or manual entries) so capacity stays correct.

### 5.7 Languages
- Turkish at `/`, German at `/de/`. A language switch is in the top bar. `hreflang` and `lang` attributes are set.
- Legal pages exist in German, which is legally relevant, with Turkish versions linking to them or translated.

### 5.8 Legal pages
- `/impressum` and `/datenschutz` (plus `/de/...`).
- Datenschutz covers GitHub Pages hosting, server logs, pretix (when buying), YouTube (click-to-load, nocookie), and external links. It mentions no analytics and no cookies.

### 5.9 Repository and deployment
- Git repository in `C:\Users\egeme\Desktop\mitAllesWebSite`, branch `main`, pushed to a new GitHub repository on the user's account.
- `.superpowers/` is git-ignored.
- A GitHub Actions workflow builds on push to `main`, runs daily on a schedule, and deploys to GitHub Pages.
- Domain handling: `site` and `base` come from one config value. When the domain is bought, add `public/CNAME` and switch the config; the README describes the DNS records.
- README (English): how to run locally, how to edit content in the GitHub web UI with screenshots, how to add a concert, how the pretix and door setup works.

## 6. Left to the builder
- Astro version, project layout beyond the content paths above, and CSS approach (plain CSS with custom properties preferred; no UI framework).
- Lightbox implementation: a small vanilla script or native `<dialog>`.
- Picking about 12–16 gallery photos, one hero photo and 6 press photos from the 21.11 night (12.09 only if colour-correctable). Prefer photos where faces are visible and all five members appear across the set. Export with stripped EXIF.
- Which YouTube videos to list. Pick from the channel; the user can reorder in `videos.yaml`.
- Favicon from the logo, Open Graph image (logo + photo) for Instagram/WhatsApp link previews.
- Tests: unit tests for the next-concert selection and the content schema, plus a build check in CI. Accessibility and design review with the 21st `check` tool and the design accessibility-review skill before launch.
- Use 21st.dev only for structural references (event listing, gallery). The visual style stays the one in 5.2.
