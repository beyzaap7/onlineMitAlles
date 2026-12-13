// Fails while something the public site needs is still a placeholder:
// the Impressum data in content/legal.yaml and the contact form address in
// content/contact.yaml. Runs in the deploy workflow, so the site cannot go public without them.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const PLACEHOLDERS = ['TODO-IMPRESSUM', 'TODO-FORMSPREE'];

/** @param {Record<string, unknown>} legal @param {Record<string, unknown>} contact @returns {string[]} */
export function findLaunchBlockers(legal, contact) {
  const blockers = [];
  for (const [prefix, data] of [['legal', legal], ['contact', contact]]) {
    for (const [key, value] of Object.entries(data)) {
      if (PLACEHOLDERS.some((p) => String(value).includes(p))) blockers.push(`${prefix}.${key}`);
    }
  }
  return blockers;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const legal = parse(readFileSync('content/legal.yaml', 'utf8'));
  const contact = parse(readFileSync('content/contact.yaml', 'utf8'));
  const blockers = findLaunchBlockers(legal, contact);
  if (blockers.length > 0) {
    console.error(`Not ready to go public, still placeholders: ${blockers.join(', ')} (content/legal.yaml, content/contact.yaml).`);
    process.exit(1);
  }
  console.log('Impressum and contact form are filled in.');
}
