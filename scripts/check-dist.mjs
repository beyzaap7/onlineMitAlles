// Checks the built site in dist/:
//  1. every internal link or asset (href/src/srcset starting with "/") carries the base
//     path and points to a file that exists;
//  2. nothing is loaded from another host on page load (GDPR: no third-party requests
//     before the visitor clicks). Plain <a href> links to other sites are fine.
// Usage: node scripts/check-dist.mjs dist
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const TAG = /<([a-zA-Z][\w-]*)\b([^>]*)>/g;
const ATTR = /([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

function tags(html) {
  const out = [];
  for (const m of html.matchAll(TAG)) {
    const attrs = {};
    for (const a of m[2].matchAll(ATTR)) attrs[a[1].toLowerCase()] = a[3] ?? a[4] ?? '';
    out.push({ name: m[1].toLowerCase(), attrs });
  }
  return out;
}

function srcsetUrls(value) {
  return value
    .split(',')
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);
}

function urlsOf(tag) {
  const urls = [];
  for (const key of ['href', 'src']) if (tag.attrs[key]) urls.push(tag.attrs[key]);
  if (tag.attrs.srcset) urls.push(...srcsetUrls(tag.attrs.srcset));
  return urls;
}

const isExternal = (u) => /^(https?:)?\/\//i.test(u);

function resolves(distDir, base, url) {
  const path = decodeURI(url.split(/[?#]/)[0]);
  if (!path.startsWith(base)) return false;
  const rel = path.slice(base.length);
  const target = join(distDir, rel);
  if (rel === '' || rel.endsWith('/')) return existsSync(join(target, 'index.html'));
  if (existsSync(target) && statSync(target).isFile()) return true;
  return existsSync(join(target, 'index.html'));
}

/** @returns {string[]} "file: url" for every internal url that does not resolve */
export function findBrokenLinks(distDir, base) {
  const found = [];
  for (const file of walk(distDir)) {
    const name = relative(distDir, file).replaceAll('\\', '/');
    let urls = [];
    if (file.endsWith('.html')) {
      urls = tags(readFileSync(file, 'utf8')).flatMap(urlsOf);
    } else if (file.endsWith('.css')) {
      urls = [...readFileSync(file, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
    }
    for (const url of urls) {
      if (!url.startsWith('/') || url.startsWith('//')) continue;
      if (!resolves(distDir, base, url)) found.push(`${name}: ${url}`);
    }
  }
  return found;
}

const LOADING_LINK_RELS = /stylesheet|preload|prefetch|modulepreload|icon|manifest|preconnect|dns-prefetch/i;

/** @returns {string[]} "file: <tag> url" for every resource loaded from another host */
export function findThirdPartyLoads(distDir) {
  const found = [];
  for (const file of walk(distDir)) {
    const name = relative(distDir, file).replaceAll('\\', '/');
    if (file.endsWith('.html')) {
      for (const tag of tags(readFileSync(file, 'utf8'))) {
        let urls = [];
        if (tag.name === 'link') {
          if (LOADING_LINK_RELS.test(tag.attrs.rel ?? '') && tag.attrs.href) urls = [tag.attrs.href];
        } else if (['script', 'img', 'iframe', 'source', 'video', 'audio', 'embed', 'object'].includes(tag.name)) {
          urls = urlsOf(tag).concat(tag.attrs.data ? [tag.attrs.data] : []);
        }
        for (const url of urls) if (isExternal(url)) found.push(`${name}: <${tag.name}> ${url}`);
        if (tag.attrs.style) {
          for (const m of tag.attrs.style.matchAll(/url\(\s*['"]?([^'")]+)/g)) {
            if (isExternal(m[1])) found.push(`${name}: style ${m[1]}`);
          }
        }
      }
    } else if (file.endsWith('.css')) {
      for (const m of readFileSync(file, 'utf8').matchAll(/(?:url\(\s*['"]?|@import\s+['"])([^'")]+)/g)) {
        if (isExternal(m[1])) found.push(`${name}: css ${m[1]}`);
      }
    }
  }
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const distDir = process.argv[2] ?? 'dist';
  const { siteAndBase } = await import('../site.config.mjs');
  const { base } = siteAndBase();
  const broken = findBrokenLinks(distDir, base);
  const external = findThirdPartyLoads(distDir);
  for (const b of broken) console.error(`broken link   ${b}`);
  for (const e of external) console.error(`third-party   ${e}`);
  if (broken.length || external.length) {
    console.error(`${broken.length} broken link(s), ${external.length} third-party load(s).`);
    process.exit(1);
  }
  console.log(`dist check: all internal links resolve under ${base}, no third-party loads.`);
}
