// The one domain setting for the whole site.
// While no domain is bought, the site runs on GitHub Pages under /onlineMitAlles/.
// When the domain is ready: set CUSTOM_DOMAIN (for example 'onlinemitalles.com')
// and add public/CNAME with that domain. See README.md.
export const CUSTOM_DOMAIN = null;

export const GITHUB_OWNER = 'beyzaap7';
export const GITHUB_REPO = 'onlineMitAlles';

/** @param {string | null} domain */
export function siteAndBaseFor(domain) {
  if (domain) return { site: `https://${domain}`, base: '/' };
  return { site: `https://${GITHUB_OWNER}.github.io`, base: `/${GITHUB_REPO}/` };
}

export function siteAndBase() {
  return siteAndBaseFor(CUSTOM_DOMAIN);
}
