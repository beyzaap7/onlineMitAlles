# Contact form instead of Nr.5: design

Date: 2026-12-14
Status: approved by the user on 2026-12-14
Changes: `2026-12-13-mit-alles-website-design.md` (section 5.1 Nr.5, 5.4 press zip, 3 press photo credit)

## Intent
The user does not need the Nr.5 venue section. Instead, people should be able to write to the band from the site without opening a mail app. Who writes: fans with questions about a concert or the venue, people with ticket questions, venues that want to book the band, and other event organisers.

## Decisions (the user's)
- Remove Nr.5 completely: venue text, press zip download, copyable press bios, mailto button. The menu becomes Nr.1 to Nr.4.
- The contact is not a numbered section. A "Bizimle iletişime geçin / Kontakt" button fits into the existing design; clicking it opens the form.

## Design (approved as proposed)
- Openers, one shared form:
  - a small link under the Nr.1 concert block: "Konser ya da biletle ilgili sorun mu var? Bize yaz", which opens the form with the subject preset to concert/ticket;
  - a yellow button at the top of the black footer, on every page (home and legal pages);
  - on desktop, an unnumbered row in the hero menu board: "Bize yazın ........ →".
- The form opens in a native `<dialog>` over the page, like the photo viewer.
- Fields: subject (Konser / bilet sorusu, Mekân / booking, Etkinlik / organizasyon, Diğer), name, e-mail, message. All fields are required; the subject has a default.
- After sending: an in-dialog "message received" state. On failure: an error line plus mitallesband@gmail.com.
- A one-line privacy note under the form linking to the Datenschutz page.
- Spam: a hidden honeypot field, no CAPTCHA.
- Without JavaScript the openers are links to a contact anchor/page where the same form posts normally to the service and lands on its thank-you page.
- The e-mail address stays in the footer and the Impressum.
- Press zip and press bios are deleted from the repo.

## Approaches
- **Hosted form service (picked): Formspree.** The browser posts the form to Formspree only when the visitor presses send; Formspree forwards it to the band's Gmail. Free plan: 50 messages a month, spam filtering, an inbox dashboard. The band creates the account; Claude cannot.
- Web3Forms: similar, free, no dashboard. Not picked: fewer tools for the band.
- mailto form (opens the visitor's mail app): no third party, but that is exactly what the user wants to replace.

## Constraints
- GDPR: no request to Formspree before the visitor sends. Datenschutz gets a section on the contact form; where Formspree processes data is checked from Formspree's own pages before writing it, not assumed.
- The Formspree form endpoint is a single setting in a content file so a non-coder can change it; the build fails with a clear message if it is malformed. A placeholder until the band creates the account.
- Copy rules unchanged: TR and DE, no em dashes, run ig-human, no invented facts.

## Left to the builder
Exact copy of the dialog texts, the no-JS fallback route, dialog layout and styling within the existing palette.
