// Regenerates docs/sanity-ukrainian-content.json from the human-reviewed markdown.
// Usage: node scripts/build-sanity-uk-json.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMarkdown } from './lib/sanityImportUk.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const markdown = readFileSync(join(root, 'docs', 'sanity-ukrainian-content.md'), 'utf8');
const { items, skipped } = parseMarkdown(markdown);

const output = {
  _note:
    'DRAFT machine-assisted Ukrainian translations. Source of truth is docs/sanity-ukrainian-content.md; regenerate with `node scripts/build-sanity-uk-json.mjs` after editing it. Review before running scripts/sanity-import-uk.mjs --apply.',
  documents: items,
};
writeFileSync(join(root, 'docs', 'sanity-ukrainian-content.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');

console.log(`Wrote ${items.length} documents.`);
for (const entry of skipped) console.log(`Skipped (marked "leave empty"): ${entry.id} ${entry.field}`);
