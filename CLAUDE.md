# Mit Alles website

Single-page band site for Mit Alles (Turkish rock band, Stuttgart). Astro static site, TR at `/` and DE at `/de/`, deployed to GitHub Pages from `beyzaap7/mitalles-website`. Ticket sales through an embedded pretix widget.

**Source of truth:** `docs/superpowers/specs/2026-12-13-mit-alles-website-design.md`. Read it before planning or building. Plans go to `docs/superpowers/plans/`.

## Rules
- Code, file names, comments, README and commit messages are in English. Talk to the user in Turkish.
- Never write the band's old name anywhere in this repo. It is listed in `../mitAllesSocialMedia/CLAUDE.md`. Before every push, grep the repo, the image EXIF data and `content/videos.yaml` for it.
- Never name the original artists of covered songs.
- Real band photos only (photographer: Esra, @framedbyesra, credit her). No AI-generated or stock images. Never redraw the logo.
- Copy must not read as AI-written. Keep the user's own words, use no em dashes, no buzzwords. Run the ig-human skill on new copy.
- Do not invent facts (dates, venues, years, numbers). Ask.
- Impressum data is a placeholder until the user provides it. Do not make the site public before then.

## Assets (read-only, outside the repo)
- `C:/Users/egeme/Desktop/mitAllesSocialMedia/data/21.11 Fotoğraf/`: best photos. Use `12.09 Fotoğraf/` only if the colour can be fixed.
- Logos: `../mitAllesSocialMedia/logo01.jpeg` (black) and `../mitAllesSocialMedia/cikti/logo/logo_beyaz.png` (white).
- Font: Montserrat (OFL), in `../mitAllesSocialMedia/cikti/fontlar/`.

## Environment and token hygiene
- Windows 11. Node is in `C:\Program Files\nodejs`. In Git Bash, run `export PATH="/c/Program Files/nodejs:$PATH"` first. There is no `gh` CLI; push over HTTPS with Git Credential Manager.
- Never Read full-size photos. Build a small contact sheet with Pillow (`python -I`) and view that.
- Keep command output short (`--silent`, `| tail`). Read files in ranges.
