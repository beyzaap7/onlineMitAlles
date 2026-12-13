// Fails while content/legal.yaml still holds the TODO-IMPRESSUM placeholder.
// Runs in the deploy workflow, so the site cannot go public without a real Impressum.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

export const PLACEHOLDER = 'TODO-IMPRESSUM';

/** @param {Record<string, unknown>} legal @returns {string[]} */
export function findPlaceholders(legal) {
  return Object.entries(legal)
    .filter(([, value]) => String(value).includes(PLACEHOLDER))
    .map(([key]) => key);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const legal = parse(readFileSync('content/legal.yaml', 'utf8'));
  const missing = findPlaceholders(legal);
  if (missing.length > 0) {
    console.error(`Impressum is not filled in yet: ${missing.join(', ')} in content/legal.yaml still say ${PLACEHOLDER}.`);
    process.exit(1);
  }
  console.log('Impressum data present.');
}
