// Writes the reviewed English + Ukrainian copy (docs/sanity-content-update.json) into existing Sanity documents.
// DRY RUN by default; nothing is written without --apply. Run with --help for details.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAFT_PREFIX, buildPlan, formatPlan, hasDraft, parseArgs, summarize, validateFieldNames } from './lib/sanityImportUk.mjs';
import { validateItemsShape } from './lib/sanityContentUpdate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_VERSION = '2022-02-01';
const DATA_FILE = join(root, 'docs', 'sanity-content-update.json');

const HELP = `Update copy (English and Ukrainian fields) of existing Sanity documents.

Usage: node scripts/sanity-update-content.mjs [--apply] [--overwrite] [--only <documentId>] [--help]

Environment (export these in your shell; they are never read from files):
  SANITY_PROJECT_ID   required
  SANITY_DATASET      optional, default "production"
  SANITY_WRITE_TOKEN  required only with --apply; needs Editor permission.
                      Also used for reading if the dataset is private (dry run too).

Default is a DRY RUN: documents are fetched read-only and a diff table is printed.
  --apply        write the changes (client.patch(id).ifRevisionId(rev).set(fields).commit() per document)
  --overwrite    also replace fields that already have a value (default: skip and report them).
                 Needed for every English field, since those are already filled.
  --only <id>    process a single document id from the JSON
  --help         show this text

Only the published document is patched, only the listed fields are set, and no document is created.
A document that has a "drafts.<id>" version is skipped: publish or discard the draft first, then re-run.
Roles inside experiences are matched by their current English name; after a rename, a re-run reports
"role not found" for that role (expected).`;

function loadClientFactory() {
  // The repo has no root node_modules: borrow @sanity/client from frontend, then backend.
  for (const folder of ['frontend', 'backend']) {
    try {
      const factory = createRequire(join(root, folder, 'package.json'))('@sanity/client');
      return factory.default || factory;
    } catch {
      // Not installed in this folder; try the next one.
    }
  }
  throw new Error('Could not find @sanity/client in frontend/node_modules or backend/node_modules.');
}

function readSchemaTexts() {
  const folder = join(root, 'backend', 'schemas');
  return Object.fromEntries(
    readdirSync(folder)
      .filter((file) => file.endsWith('.js') && file !== 'schema.js')
      .map((file) => [file.replace(/\.js$/, ''), readFileSync(join(folder, file), 'utf8')]),
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return 0;
  }
  if (args.errors.length) {
    console.error(`${args.errors.join('\n')}\n\n${HELP}`);
    return 1;
  }

  // Validate the data locally first, so mistakes surface even without credentials.
  const data = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  const dataErrors = validateItemsShape(data);
  if (dataErrors.length === 0) dataErrors.push(...validateFieldNames(data, readSchemaTexts()));
  if (dataErrors.length) {
    console.error(`docs/sanity-content-update.json is invalid:\n${dataErrors.join('\n')}`);
    return 1;
  }
  const items = args.only ? data.filter((entry) => entry.id === args.only) : data;
  if (items.length === 0) {
    console.error(`No document with id "${args.only}" in the JSON.`);
    return 1;
  }
  const itemsById = Object.fromEntries(items.map((entry) => [entry.id, entry]));

  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET || 'production';
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId) {
    console.error('SANITY_PROJECT_ID is not set.');
    return 1;
  }
  if (args.apply && !token) {
    console.error('SANITY_WRITE_TOKEN is not set (required with --apply).');
    return 1;
  }

  const client = loadClientFactory()({ projectId, dataset, apiVersion: API_VERSION, useCdn: false, token: token || undefined });
  const ids = items.flatMap((entry) => [entry.id, `${DRAFT_PREFIX}${entry.id}`]);
  const fetched = await client.fetch('*[_id in $ids]', { ids });
  const docsById = Object.fromEntries(fetched.map((doc) => [doc._id, doc]));

  const plans = buildPlan(items, docsById, { overwrite: args.overwrite });
  console.log(`${args.apply ? 'APPLY' : 'DRY RUN'} - project ${projectId}, dataset ${dataset}\n`);
  console.log(formatPlan(plans, itemsById).join('\n'));

  const draftIds = new Set(items.filter((entry) => hasDraft(entry.id, docsById)).map((entry) => entry.id));
  for (const id of draftIds) {
    console.warn(`\nSKIPPED: draft "${DRAFT_PREFIX}${id}" exists. Publish or discard it in the Studio, then re-run.`);
  }

  const summary = summarize(plans);
  let failures = summary.missing + summary.mismatched + summary.roleNotFound + draftIds.size;
  console.log(
    `\nDocuments found: ${summary.found}, missing: ${summary.missing}, type mismatch: ${summary.mismatched}, skipped (draft exists): ${draftIds.size}. ` +
      `Fields to set: ${summary.fieldsToSet}, unchanged: ${summary.unchanged}, skipped (already filled): ${summary.skippedExisting}, roles not found: ${summary.roleNotFound}.`,
  );

  if (!args.apply) {
    console.log('\nDry run only, nothing was written. Re-run with --apply to write.');
    return failures ? 1 : 0;
  }

  for (const plan of plans) {
    if (plan.status !== 'ok' || draftIds.has(plan.id) || Object.keys(plan.set).length === 0) continue;
    try {
      // ifRevisionId makes the write fail instead of clobbering an edit made since we fetched.
      await client.patch(plan.id).ifRevisionId(docsById[plan.id]._rev).set(plan.set).commit();
      console.log(`Patched ${plan.id}: ${Object.keys(plan.set).length} field(s)`);
    } catch (error) {
      failures += 1;
      console.error(`FAILED ${plan.id}: ${error.message}`);
    }
  }
  console.log(failures ? `\nFinished with ${failures} problem(s).` : '\nDone.');
  return failures ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  },
);
