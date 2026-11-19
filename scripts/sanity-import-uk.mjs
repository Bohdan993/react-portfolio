// Writes the reviewed Ukrainian translations (docs/sanity-ukrainian-content.json) into Sanity.
// DRY RUN by default; nothing is written without --apply. Run with --help for details.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAFT_PREFIX, buildPlan, formatPlan, hasDraft, parseArgs, summarize } from './lib/sanityImportUk.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_VERSION = '2022-02-01';

const HELP = `Import Ukrainian translations into Sanity.

Usage: node scripts/sanity-import-uk.mjs [--apply] [--overwrite] [--only <documentId>] [--help]

Environment (export these in your shell; they are never read from files):
  SANITY_PROJECT_ID   required
  SANITY_DATASET      optional, default "production"
  SANITY_WRITE_TOKEN  required only with --apply; needs Editor permission.
                      Also used for reading if the dataset is private (dry run too).

Default is a DRY RUN: documents are fetched read-only and a diff table is printed.
  --apply        write the changes (client.patch(id).set(fields).commit() per document)
  --overwrite    also replace Uk fields that already have a value (default: skip and report them)
  --only <id>    process a single document id from the JSON
  --help         show this text

Only the published document is patched, only the listed Uk fields are set, and no document is created.
If a "drafts.<id>" version exists you get a warning: publish or discard that draft afterwards,
otherwise publishing the stale draft later would overwrite the imported values.`;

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

  const data = JSON.parse(readFileSync(join(root, 'docs', 'sanity-ukrainian-content.json'), 'utf8'));
  const items = args.only ? data.documents.filter((entry) => entry.id === args.only) : data.documents;
  if (items.length === 0) {
    console.error(args.only ? `No document with id "${args.only}" in the JSON.` : 'The JSON has no documents.');
    return 1;
  }
  const itemsById = Object.fromEntries(items.map((entry) => [entry.id, entry]));

  const client = loadClientFactory()({ projectId, dataset, apiVersion: API_VERSION, useCdn: false, token: token || undefined });
  const ids = items.flatMap((entry) => [entry.id, `${DRAFT_PREFIX}${entry.id}`]);
  const fetched = await client.fetch('*[_id in $ids]', { ids });
  const docsById = Object.fromEntries(fetched.map((doc) => [doc._id, doc]));

  const plans = buildPlan(items, docsById, { overwrite: args.overwrite });
  console.log(`${args.apply ? 'APPLY' : 'DRY RUN'} - project ${projectId}, dataset ${dataset}\n`);
  console.log(formatPlan(plans, itemsById).join('\n'));

  const warnings = items.filter((entry) => hasDraft(entry.id, docsById));
  for (const entry of warnings) {
    console.warn(`\nWARNING: draft "${DRAFT_PREFIX}${entry.id}" exists. Only the published document is patched; publish or discard the draft afterwards.`);
  }

  const summary = summarize(plans);
  let failures = summary.missing + summary.mismatched + summary.roleNotFound;
  console.log(
    `\nDocuments found: ${summary.found}, missing: ${summary.missing}, type mismatch: ${summary.mismatched}. ` +
      `Fields to set: ${summary.fieldsToSet}, unchanged: ${summary.unchanged}, skipped (already filled): ${summary.skippedExisting}, roles not found: ${summary.roleNotFound}.`,
  );

  if (!args.apply) {
    console.log('\nDry run only, nothing was written. Re-run with --apply to write.');
    return failures ? 1 : 0;
  }

  for (const plan of plans) {
    if (plan.status !== 'ok' || Object.keys(plan.set).length === 0) continue;
    try {
      // ifRevisionId makes the write fail instead of clobbering an edit made since we fetched.
      await client.patch(plan.id).ifRevisionId(docsById[plan.id]._rev).set(plan.set).commit();
      console.log(`Patched ${plan.id}: ${Object.keys(plan.set).length} field(s)`);
    } catch (error) {
      failures += 1;
      console.error(`FAILED ${plan.id}: ${error.message}`);
    }
  }
  if (warnings.length) console.log('\nReminder: publish or discard the drafts listed above.');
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
