# Mit Alles website

The website of Mit Alles, a Turkish rock band from Stuttgart. Turkish at `/`, German at `/de/`.

It is a static site built with [Astro](https://astro.build). Every push to `main` builds and publishes it to GitHub Pages, and it also rebuilds by itself every night, so past concerts move to the "past concerts" list without anyone touching anything.

GitHub pauses nightly runs in a repository that has had no commits for 60 days. If that happens, the "Actions" tab shows a banner with an "Enable workflow" button: click it. Until then the page itself still hides a concert's ticket button once the concert day is over, so nobody can buy a ticket for a past night.

## Changing the site without coding

All texts, concerts and videos live in plain files in the `content/` folder. You can change them directly on github.com:

1. Open the file on github.com (for example `content/concerts.yaml`).
2. Click the pencil icon ("Edit this file").
3. Change the text. Keep the indentation (the spaces at the start of a line) exactly as it is.
4. Click "Commit changes", then "Commit changes" again.
5. After about two minutes the site is updated. You can watch it under the "Actions" tab.

<!-- screenshot: edit-pencil -->
<!-- screenshot: commit-dialog -->

**If you make a mistake** (for example a date written as `21.11.2026` instead of `2026-11-21`), nothing breaks: the build stops, the old version of the site stays online, and the "Actions" tab shows a red cross. Click it to see a message such as:

```
content/concerts.yaml: [3].date: use YYYY-MM-DD, for example 2026-11-21
```

`[3]` means the fourth concert in the list (counting starts at 0). Fix the line, commit again, done.

<!-- screenshot: failed-build -->

### The content files

| File | What it holds |
| --- | --- |
| `content/concerts.yaml` | All concerts, old and new |
| `content/videos.yaml` | The YouTube videos in the "Videos" section, in order |
| `content/site.tr.yaml` | All Turkish texts |
| `content/site.de.yaml` | All German texts (same fields as the Turkish file) |
| `content/legal.yaml` | Name and address for the Impressum |
| `content/contact.yaml` | The Formspree address the contact form sends to |

Every file starts with a comment block that explains each field with an example.

### Adding a concert

Open `content/concerts.yaml` and add a block at the end:

```yaml
- date: 2027-03-06
  time: "20:00"
  venue: TIMBALES Blaustern
  city: Stuttgart
  pretix_url: https://pretix.eu/mitalles/2027-03/
  door_sales: true
```

- Only `date` is required.
- Without `pretix_url` the site shows the date but no ticket button. With `door_sales: true` it says that tickets are sold at the door.
- Never delete old concerts. Once the date has passed they move to the "past concerts" list by themselves. That list shows venues that the band plays live.

### Photos

- Gallery: every `.jpg` in `src/assets/photos/gallery/` is shown, sorted by file name.
- Hero photo: `src/assets/photos/hero/hero.jpg`.

All photos are by Esra ([@framedbyesra](https://www.instagram.com/framedbyesra/)) and must be credited. Before adding photos, prepare them with the script, which turns them the right way up, makes them smaller and removes the camera data (EXIF):

```sh
python -I scripts/prepare_photos.py web 2400 src/assets/photos/gallery 2027-03-06 path/to/photo1.jpg path/to/photo2.jpg
```

### Videos

Open `content/videos.yaml`. Paste the YouTube link or the video id and write a short title in both languages yourself. Do not copy the YouTube title and never name the original artist of a cover song.

## Tickets with pretix (for the band)

The site does not sell tickets itself. It opens the pretix shop of the concert in a window on the site. Setup, once per concert:

1. Create an organiser account at [pretix.eu](https://pretix.eu) (once).
2. Connect a payment provider in pretix (for example Stripe or PayPal) (once).
3. Create an event for the concert: date, venue, ticket price, and the capacity of the venue.
4. Test first: switch the event to test mode, put its address into `pretix_url` and buy a test ticket on the site. Check that the e-mail with the QR code arrives.
5. Switch test mode off and publish the shop.
6. At the door, scan tickets with the free **pretixSCAN** app. It warns when a ticket has already been scanned.
7. Door sales: sell them through pretixPOS, or enter them in pretix as manual orders, so the capacity stays correct.

The pretix code is only loaded when a visitor presses the ticket button. Opening the page does not contact pretix (privacy, see the Datenschutz page). If pretix cannot be loaded, the button takes the visitor straight to the pretix shop page.

## Contact form (Formspree)

The "Bize yazın / Schreib uns" form sends messages through Formspree, which forwards them to mitallesband@gmail.com. Nothing is sent to Formspree until a visitor presses the send button.

To set it up or move it to another account:

1. Create a free account on formspree.io with mitallesband@gmail.com.
2. Create a new form. Formspree shows its address, for example `https://formspree.io/f/abcd1234`.
3. Put that address into `content/contact.yaml` as `form_endpoint`.
4. Send a test message through the site. Formspree asks you by e-mail to confirm the first message; after that, messages arrive in the inbox.

Visitors without JavaScript get the same form on its own page (`/kontakt/`, `/de/kontakt/`).

## The domain

The site runs at `https://beyzaap7.github.io/onlineMitAlles/` until a domain is bought. To switch to a domain such as `onlinemitalles.com`:

1. In `site.config.mjs`, set `CUSTOM_DOMAIN = 'onlinemitalles.com'`.
2. Create `public/CNAME` containing only `onlinemitalles.com`.
3. At the domain provider, add these DNS records:
   - four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - one `CNAME` record for `www` pointing to `beyzaap7.github.io`
4. In the repository on github.com: Settings, Pages, enter the domain under "Custom domain" and tick "Enforce HTTPS" once it is available.

## Before the site goes public

The deploy stops with "Not ready to go public, still placeholders" until `content/legal.yaml` holds a real name and address and `content/contact.yaml` holds the Formspree address. A c/o address or an Impressum service address is fine. The Datenschutz text is a draft and should be checked before launch.

## For developers

Requirements: Node.js 26 (see `.nvmrc`), Python 3 with Pillow for the photo scripts.

```sh
npm install
npm run dev            # local site at http://localhost:4321/onlineMitAlles/
npm test               # unit tests
npm run build          # build into dist/
npm run check:dist     # links resolve, no third-party loads
npm run check:launch   # Impressum and form address filled in
npm run check:forbidden  # names that must never appear, and photo EXIF
```

`npm run check:forbidden` reads a local, git-ignored file `.forbidden-words` (one word or phrase per line) and also runs as a git pre-push hook. Never commit that file.
