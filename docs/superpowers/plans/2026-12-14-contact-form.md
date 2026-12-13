# Contact Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Nr.5 venue section and add a contact form (Formspree) that opens in a dialog from three places: under the concert block, the footer, and the desktop menu board.

**Architecture:** One `ContactForm.astro` renders the form; `ContactDialog.astro` wraps it in a native `<dialog>` and lives in the footer, so every page has it. Openers are plain links to a `/kontakt/` page (no-JS fallback, same form posting straight to Formspree); `src/scripts/contact.ts` intercepts them, opens the dialog, and sends the form with `fetch` only when the visitor presses send. The Formspree endpoint is one value in `content/contact.yaml`.

**Tech Stack:** Astro 7, TypeScript, Vitest (jsdom, Astro Container API), zod, yaml. Same as the site.

**Spec:** `docs/superpowers/specs/2026-12-14-contact-form-design.md` (amends `docs/superpowers/specs/2026-12-13-mit-alles-website-design.md`)

## Global Constraints

- Branch `site-v1` (continue on it). Commit messages in English, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Code, comments, file names English; site copy TR and DE; talk to the user in Turkish.
- Copy: no em dashes, no buzzwords, run `ig-human` on new copy, show new copy to the user. No invented facts.
- Never write the band's old name; run `npm run check:forbidden` before any push.
- GDPR: no request to Formspree (or any third party) before the visitor presses send. `npm run check:dist` must stay green.
- Brand words keep `lang="de"`/`lang="en"` where CSS uppercases them (MIT must not become MİT).
- Palette and look from the main spec 5.2: black board, yellow/red buttons with offset shadow, Montserrat. No new colours.
- Formspree endpoint format: `https://formspree.io/f/<id>` (`<id>` letters and digits). Placeholder until the band creates the account: `TODO-FORMSPREE`.
- Contact e-mail shown on failure: `mitallesband@gmail.com`.
- Node in Git Bash: `export PATH="/c/Program Files/nodejs:$PATH"`. Write files with LF line endings (Python: `write_bytes`).

## Review Focus

1. **Formspree unreachable or rejecting** (offline, 4xx/5xx, ad blocker): the visitor sees the error line with `mitallesband@gmail.com`, and what they typed stays in the form. Test in Task 3.
2. **Double tap on send / slow network:** exactly one request; the button is disabled and shows the sending text until it finishes. Test in Task 3.
3. **Endpoint still the placeholder at launch:** `npm run check:launch` fails naming `contact.form_endpoint`; a typo such as `formspree.io/f/abc` without `https://` fails the build with a clear message. Tests in Task 2.
4. **Keyboard and screen reader:** dialog has a label, every field has a `<label>`, Esc closes, focus goes back to the opener, the success/error line is announced (`role="status"` / `role="alert"`). Tests in Tasks 3 and 4.
5. **Visitor without JavaScript:** every opener is a real link to `/kontakt/` (TR) or `/de/kontakt/` (DE), and that page's form posts directly to the endpoint. Test in Task 4 (built HTML).

---

## File Structure

```
content/contact.yaml                 form_endpoint (TODO-FORMSPREE until the account exists)
content/site.tr.yaml, site.de.yaml   - booking, - nav.booking, + contact block
src/lib/content.ts                   - booking schema, + contact strings, + ContactSettings/loadContact
src/scripts/contact.ts               dialog opening, preset subject, fetch submit, states
src/components/ContactForm.astro     the form markup (used by dialog and /kontakt/ page)
src/components/ContactDialog.astro   <dialog> around ContactForm, included by Footer
src/components/ContactPage.astro     /kontakt/ page (no-JS fallback)
src/pages/kontakt.astro, src/pages/de/kontakt.astro
src/components/Footer.astro          + yellow opener button + ContactDialog
src/components/HomePage.astro        - Booking section, + concert-question link
src/components/Hero.astro            - Nr.5 row, + unnumbered "Bize yazın" row
src/components/DatenschutzContent.astro  + Kontaktformular section
scripts/check-launch.mjs             replaces check-impressum.mjs (legal + contact placeholders)
deleted: src/components/Booking.astro, src/scripts/copy-text.ts, public/press/
README.md                            - press kit, + Formspree setup
```

---

### Task 1: Remove Nr.5 and the press kit

**Files:**
- Delete: `src/components/Booking.astro`, `src/scripts/copy-text.ts`, `public/press/mit-alles-press.zip`
- Modify: `src/components/HomePage.astro`, `src/components/Hero.astro`, `src/lib/content.ts`, `content/site.tr.yaml`, `content/site.de.yaml`, `README.md`
- Test: `tests/sections-render.test.ts`, `tests/layout.test.ts`

**Interfaces:**
- Produces: `StringsSchema` without `booking` and without `nav.booking`. Hero menu rows Nr.1–Nr.4.

- [ ] **Step 1: Write failing tests.** In `tests/layout.test.ts` (dist-based): `dist/index.html` and `dist/de/index.html` contain no `id="booking"`, no `mit-alles-press.zip`, no `Nr.5`; `dist/press/` does not exist. In `tests/sections-render.test.ts` delete the `Booking` describe (keep `About`).
- [ ] **Step 2:** `npm run build && npx vitest run tests/layout.test.ts` → FAIL on the new assertions.
- [ ] **Step 3:** Delete the files listed, the Booking section in `HomePage`, the `stringsTr/stringsDe` loads that only Booking used, the Nr.5 hero row, `booking` and `nav.booking` from schema and both YAML files, the press kit paragraph in `README.md`. Keep `scripts/prepare_photos.py` unchanged (its `press` command is harmless tooling).
- [ ] **Step 4:** `npm run build && npx vitest run && npm run check:dist` → all PASS.
- [ ] **Step 5: Commit** `feat: remove venue section and press kit`.

---

### Task 2: Contact settings, strings and launch check

**Files:**
- Create: `content/contact.yaml`, `scripts/check-launch.mjs`
- Delete: `scripts/check-impressum.mjs`
- Modify: `src/lib/content.ts`, `content/site.tr.yaml`, `content/site.de.yaml`, `package.json` (`check:launch` → `node scripts/check-launch.mjs`)
- Test: `tests/content.test.ts`, `tests/legal.test.ts`

**Interfaces:**
- Produces in `src/lib/content.ts`:
  - `ContactSettings = { form_endpoint: string }`; schema accepts exactly `TODO-FORMSPREE` or `/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/`, hint `the Formspree form address, for example https://formspree.io/f/abcd1234`.
  - `loadContact(file = 'content/contact.yaml'): ContactSettings`
  - `Strings.contact` with keys: `open_button, concert_link, menu_row, heading, subject_label, subjects{concert, booking, event, other}, name_label, email_label, message_label, send, sending, success_title, success_text, error_text, privacy_note, close, page_title`.
- Produces in `scripts/check-launch.mjs`: `findLaunchBlockers(legal: object, contact: object): string[]` returning dotted keys, for example `['legal.name', 'legal.street', 'legal.postal_city', 'contact.form_endpoint']`. CLI exits 1 listing them.

- [ ] **Step 1: Write failing tests.**
  - `content.test.ts`: real `content/contact.yaml` loads; `form_endpoint: formspree.io/f/abc` → `ContentError` containing `contact.yaml`, `form_endpoint` and `https://formspree.io/f/`; `https://formspree.io/f/xyzab12` loads; both string files have `contact.subjects` with four entries.
  - `legal.test.ts`: replace the `findPlaceholders` tests with `findLaunchBlockers(loadLegal(), loadContact())` → `['legal.name','legal.street','legal.postal_city','contact.form_endpoint']`; filled values → `[]`.
- [ ] **Step 2:** `npx vitest run tests/content.test.ts tests/legal.test.ts` → FAIL.
- [ ] **Step 3:** Implement. `content/contact.yaml` starts with an English comment block: what Formspree is, where to find the form address after creating the account, the example, and that the site will not deploy while it says `TODO-FORMSPREE`. Draft TR/DE copy for every `contact` key (subjects TR: Konser / bilet sorusu, Mekân / booking, Etkinlik / organizasyon, Diğer; `concert_link` TR: "Konser ya da biletle ilgili sorun mu var? Bize yaz"; `open_button` TR: "Bizimle iletişime geçin"; `menu_row` TR: "Bize yazın"; `error_text` must contain `mitallesband@gmail.com`; `privacy_note` one sentence saying the message is sent through Formspree when you press send). Run `ig-human` on the new copy.
- [ ] **Step 4:** `npx vitest run` → PASS. `npm run check:launch` → exit 1 listing the four keys.
- [ ] **Step 5: Commit** `feat: add contact settings, strings and launch check`.

---

### Task 3: Contact script

**Files:**
- Create: `src/scripts/contact.ts`
- Test: `tests/contact.test.ts` (`// @vitest-environment jsdom`)

**Interfaces:**
- Consumes the markup from Task 4: `dialog.contact-dialog` containing `form.contact-form[action]` with fields `subject` (select, options carry `data-key`), `name`, `email`, `message`, honeypot `_gotcha`; a submit button with `data-sending`; `[data-contact-success]` (hidden, `role="status"`); `[data-contact-error]` (hidden, `role="alert"`); a `[data-contact-close]` button. Openers: `a[data-contact-open]` with optional `data-subject="concert|booking|event|other"`.
- Produces: `initContact(root?: ParentNode, opts?: { fetch?: typeof fetch }): void`.
- Behaviour: opener click → `preventDefault`, select the option whose `data-key` equals `data-subject` (if given), reset success/error, `showModal()`, focus the name field. Submit → `preventDefault`; if `_gotcha` is filled, show success without sending; else disable the button, set its text to `data-sending`, `fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })`; `response.ok` → hide the form fields, show success, `form.reset()`; otherwise or on rejection → show error, keep field values, re-enable the button. Close button and dialog `close` → focus the opener.

- [ ] **Step 1: Write failing tests** (stub `HTMLDialogElement.prototype.showModal/close` if jsdom lacks them; pass a `vi.fn()` as `fetch`):
  - `initContact` alone never calls `fetch`.
  - clicking an opener with `data-subject="concert"` opens the dialog and selects the concert option.
  - submit posts once to the form's `action` with `Accept: application/json` and a `FormData` containing `name`, `email`, `message`, `subject`.
  - two submits before the first resolves → `fetch` called once; button disabled with the sending text.
  - `ok: true` → success element visible; `ok: false` → error visible and the message field still holds its text; rejected promise → error visible.
  - honeypot filled → no `fetch`, success visible.
  - closing returns focus to the opener.
- [ ] **Step 2:** `npx vitest run tests/contact.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `src/scripts/contact.ts`.
- [ ] **Step 4:** `npx vitest run` → PASS.
- [ ] **Step 5: Commit** `feat: add contact form script`.

---

### Task 4: Contact form, dialog, openers and fallback page

**Files:**
- Create: `src/components/ContactForm.astro`, `src/components/ContactDialog.astro`, `src/components/ContactPage.astro`, `src/pages/kontakt.astro`, `src/pages/de/kontakt.astro`
- Modify: `src/components/Footer.astro`, `src/components/HomePage.astro`, `src/components/Hero.astro`
- Test: `tests/contact-render.test.ts` (Container API), `tests/layout.test.ts` (dist)

**Interfaces:**
- Consumes: `loadContact`, `Strings.contact`, `initContact`, `withBase`.
- Produces: `ContactForm` props `{ strings: Strings; endpoint: string; idPrefix: string }` (ids unique per instance, `method="POST"`, `action={endpoint}`, every field with `<label for>`, `required` on name/email/message, `type="email"`, honeypot `_gotcha` visually hidden with `tabindex="-1"` and `autocomplete="off"`, privacy note linking to the localized Datenschutz route); `ContactDialog` props `{ lang: Lang; strings: Strings }` (`aria-labelledby` the heading, close button with `strings.contact.close`); `ContactPage` props `{ lang: Lang }`.
- Openers (all `<a data-contact-open href={withBase(lang === 'de' ? '/de/kontakt/' : '/kontakt/')}>`):
  - HomePage, directly under the Nr.1 concert board and above "past concerts": `contact.concert_link` with `data-subject="concert"`, styled as a bold underlined text link with `→`.
  - Footer, first item: `.button` (yellow on black, `contact.open_button`).
  - Footer also shows `mitallesband@gmail.com` as a plain `mailto:` text link under the button (the spec keeps the address in the footer).
  - Hero menu board (desktop only): unnumbered `MenuRow` `contact.menu_row` with right side `→`.
- Dialog look: black board panel with red offset shadow, yellow heading, fields on cream-light with 3px ink border, red send button; full width on phones, max 32rem on desktop.

- [ ] **Step 1: Write failing tests.**
  - `contact-render.test.ts`: `ContactForm` has `action="https://formspree.io/f/x1"` when given that endpoint, four `<option data-key=`, labels for `name`, `email`, `message`, and a `_gotcha` input; `ContactDialog` has `aria-labelledby` pointing at an existing id.
  - `layout.test.ts` (dist): `dist/index.html` has an opener with `data-subject="concert"` and `href` ending `/kontakt/`; `dist/de/index.html` openers end `/de/kontakt/`; `dist/kontakt/index.html` and `dist/de/kontakt/index.html` exist and contain `<form` with `action=`; `dist/impressum/index.html` contains `data-contact-open` (footer on legal pages). Footer contains `mailto:mitallesband@gmail.com`.
- [ ] **Step 2:** `npm run build && npx vitest run tests/contact-render.test.ts tests/layout.test.ts` → FAIL.
- [ ] **Step 3:** Implement. `ContactDialog` includes the `<script>` that calls `initContact()`.
- [ ] **Step 4:** `npm run build && npx vitest run && npm run check:dist` → PASS (the form `action` is not a page-load request).
- [ ] **Step 5:** Screenshots (headless Edge via the scratchpad `frame.sh`/`shot.sh` helpers) of TR at 375px (concert link, footer button) and DE at 1280px (menu row). Open the dialog state by loading the page with a small test HTML that calls `showModal()` if needed, or check the `/kontakt/` page look.
- [ ] **Step 6: Commit** `feat: add contact dialog, openers and fallback page`.

---

### Task 5: Datenschutz, README, checks

**Files:**
- Modify: `src/components/DatenschutzContent.astro`, `README.md`
- Test: `tests/datenschutz.test.ts`

- [ ] **Step 1:** Read Formspree's own privacy policy and terms (web-fetch) and note the legal entity, its address and the stated basis for transfer to the USA. Do not write anything about Formspree that those pages do not say.
- [ ] **Step 2: Write failing test:** the Datenschutz text contains a `Kontaktformular` heading, `Formspree`, and states that data is sent only when the form is submitted.
- [ ] **Step 3:** Run → FAIL. Add section "Kontaktformular" (renumber the following sections): what is sent (subject, name, e-mail, message), only on submit, to Formspree (entity and address from Step 1), forwarded to our Gmail, Art. 6 Abs. 1 lit. b DSGVO for booking requests and lit. f otherwise, USA transfer basis as Formspree states it, deletion when no longer needed. Run → PASS.
- [ ] **Step 4:** README: replace the press-kit section with "Contact form": the band creates a free Formspree account with mitallesband@gmail.com, creates a form, pastes its address into `content/contact.yaml`; the first message must be confirmed in the Formspree e-mail; the deploy is blocked until both Impressum and the form address are filled in.
- [ ] **Step 5:** `npm run build && npx vitest run && npm run check:dist && npm run check:forbidden` → all exit 0; `npm run check:launch` → exit 1 with the four keys (expected until the user gives the data).
- [ ] **Step 6: Commit** `docs: describe the contact form in Datenschutz and README`.
- [ ] **Step 7:** Show the user the new copy (TR/DE contact strings) and screenshots; tell them what they must do: create the Formspree account and send the form address, plus the Impressum data.
