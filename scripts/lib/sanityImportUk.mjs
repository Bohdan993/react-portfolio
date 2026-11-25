// Pure helpers for scripts/sanity-import-uk.mjs. No IO here, so they are unit-testable.

export const DRAFT_PREFIX = 'drafts.';

// Markdown field label -> Studio field name for fields that live on the document itself.
const DOC_FIELD_BY_LABEL = {
  title: 'titleUk',
  description: 'descriptionUk',
  year: 'yearUk',
  company: 'companyUk',
  feedback: 'feedbackUk',
};

// A Ukrainian cell like "X (leave empty, same text)" means: do not write the field.
const LEAVE_EMPTY_MARKER = /\(leave empty[^)]*\)\s*$/i;

/**
 * Parse docs/sanity-ukrainian-content.md into import items.
 * Returns { items, skipped } where skipped lists fields deliberately left empty.
 * Experience roles become `works: [{ match: { name }, fields }]` (matched by the English role name).
 */
export function parseMarkdown(markdown) {
  const items = [];
  const skipped = [];
  let type = null;
  let item = null;
  let role = null;
  let inFence = false;
  let fenceLines = [];
  let fenceIndex = 0;

  for (const line of markdown.split(/\r?\n/)) {
    if (inFence) {
      if (line.startsWith('```')) {
        inFence = false;
        // The first fenced block of a document is the Ukrainian description; the second is the English original.
        if (fenceIndex === 0 && role) role.fields.descriptionUk = fenceLines.join('\n');
        fenceIndex += 1;
      } else {
        fenceLines.push(line);
      }
      continue;
    }
    if (line.startsWith('```')) {
      inFence = true;
      fenceLines = [];
      continue;
    }
    const typeMatch = line.match(/^## (\w+) \(/);
    if (typeMatch) {
      type = typeMatch[1];
      item = null;
      continue;
    }
    const docMatch = line.match(/^### .*\(`([^`]+)`\)\s*$/);
    if (docMatch && type) {
      item = { id: docMatch[1], type, fields: {} };
      role = null;
      fenceIndex = 0;
      items.push(item);
      continue;
    }
    if (!item) continue;
    const row = line.match(/^\| (.+?) \| (.*?) \| (.*) \|$/);
    if (!row) continue;
    const [, label, english, ukrainian] = row;
    if (label === 'Field' || /^-+$/.test(label)) continue;

    if (label === 'role name') {
      role = { match: { name: english }, fields: { nameUk: ukrainian } };
      item.works = [role];
      continue;
    }
    // "company" inside an experiences document belongs to the role, everywhere else to the document.
    const target = label === 'company' && role ? role.fields : item.fields;
    const fieldName = DOC_FIELD_BY_LABEL[label];
    if (!fieldName) throw new Error(`Unknown field label "${label}" in document ${item.id}`);
    if (LEAVE_EMPTY_MARKER.test(ukrainian)) {
      skipped.push({ id: item.id, field: fieldName, reason: ukrainian });
      continue;
    }
    target[fieldName] = ukrainian;
  }
  return { items, skipped };
}

/**
 * Every field name used by the data must be declared (as `name: '<field>'`) in the schema of its type.
 * A dotted path ("image.crop") is checked by its top-level field ("image").
 */
export function validateFieldNames(items, schemaTextByType) {
  const errors = [];
  const declares = (type, field) => {
    const text = schemaTextByType[type];
    return typeof text === 'string' && new RegExp(`name:\\s*['"]${field}['"]`).test(text);
  };
  for (const item of items) {
    if (typeof schemaTextByType[item.type] !== 'string') {
      errors.push(`${item.id}: no schema text for type "${item.type}"`);
      continue;
    }
    for (const field of Object.keys(item.fields)) {
      if (!declares(item.type, field.split('.')[0])) errors.push(`${item.id}: field "${field}" is not in the ${item.type} schema`);
    }
    for (const work of item.works || []) {
      for (const field of Object.keys(work.fields)) {
        if (!declares('workExperience', field)) errors.push(`${item.id}: role field "${field}" is not in the workExperience schema`);
      }
    }
  }
  return errors;
}

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

const isFilled = (value) =>
  Number.isFinite(value) || isPlainObject(value) || (typeof value === 'string' && value.trim() !== '');

// Strings and numbers compare by value; objects (e.g. an image crop) by content.
const isSameValue = (a, b) => a === b || (isPlainObject(a) && isPlainObject(b) && JSON.stringify(a) === JSON.stringify(b));

// "image.crop" -> doc.image.crop (undefined when any step is missing).
const getPath = (doc, path) => path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), doc);

function planField({ path, field, current, next, overwrite }) {
  let action = 'set';
  if (isSameValue(current, next)) action = 'unchanged';
  else if (isFilled(current) && !overwrite) action = 'skip-existing';
  return { path, field, current: current ?? '', next, action };
}

/**
 * Build the plan for one item against the fetched published document (undefined if missing).
 * Returns { id, status: 'ok'|'missing'|'type-mismatch', rows, set }. `set` maps patch paths to values
 * and only contains fields that will really be written.
 */
export function buildDocPlan(item, doc, { overwrite = false } = {}) {
  if (!doc) return { id: item.id, status: 'missing', rows: [], set: {} };
  if (doc._type !== item.type) return { id: item.id, status: 'type-mismatch', rows: [], set: {}, foundType: doc._type };

  const rows = [];
  for (const [field, next] of Object.entries(item.fields)) {
    rows.push(planField({ path: field, field, current: getPath(doc, field), next, overwrite }));
  }
  for (const work of item.works || []) {
    const index = (doc.works || []).findIndex((entry) => entry && entry.name === work.match.name);
    if (index === -1) {
      for (const [field, next] of Object.entries(work.fields)) {
        rows.push({ path: null, field: `works[${work.match.name}].${field}`, current: '', next, action: 'role-not-found' });
      }
      continue;
    }
    const entry = doc.works[index];
    // _key paths survive reordering by editors; fall back to the index for legacy items without a key.
    const base = entry._key ? `works[_key=="${entry._key}"]` : `works[${index}]`;
    for (const [field, next] of Object.entries(work.fields)) {
      rows.push(planField({ path: `${base}.${field}`, field: `works[${work.match.name}].${field}`, current: entry[field], next, overwrite }));
    }
  }
  const set = {};
  for (const row of rows) if (row.action === 'set') set[row.path] = row.next;
  return { id: item.id, status: 'ok', rows, set };
}

export function buildPlan(items, docsById, options) {
  return items.map((item) => buildDocPlan(item, docsById[item.id], options));
}

export const hasDraft = (id, docsById) => Boolean(docsById[`${DRAFT_PREFIX}${id}`]);

/** Parse argv (without node and script path). */
export function parseArgs(argv) {
  const args = { apply: false, overwrite: false, help: false, only: null, errors: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--apply') args.apply = true;
    else if (arg === '--overwrite') args.overwrite = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg === '--only') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) args.errors.push('--only needs a document id');
      else {
        args.only = value;
        i += 1;
      }
    } else args.errors.push(`Unknown argument: ${arg}`);
  }
  return args;
}

const MAX_CELL_LENGTH = 60;

const truncate = (value) => {
  const text = isPlainObject(value) ? JSON.stringify(value) : String(value);
  const single = text.replace(/\n/g, '\\n');
  return single.length > MAX_CELL_LENGTH ? `${single.slice(0, MAX_CELL_LENGTH - 3)}...` : single;
};

/** One line per field: "<type/id> | <field> | <current> -> <new>" or a status word. */
export function formatPlan(plans, itemsById) {
  const lines = [];
  for (const plan of plans) {
    const label = `${itemsById[plan.id].type}/${plan.id}`;
    if (plan.status === 'missing') {
      lines.push(`${label} | (document) | document not found`);
    } else if (plan.status === 'type-mismatch') {
      lines.push(`${label} | (document) | type mismatch: found "${plan.foundType}"`);
    } else {
      for (const row of plan.rows) {
        let change;
        if (row.action === 'unchanged') change = 'unchanged';
        else if (row.action === 'role-not-found') change = 'role not found in document';
        else {
          const arrow = `${row.current ? `"${truncate(row.current)}"` : '(empty)'} -> "${truncate(row.next)}"`;
          change = row.action === 'skip-existing' ? `SKIP (already filled, use --overwrite): ${arrow}` : arrow;
        }
        lines.push(`${label} | ${row.field} | ${change}`);
      }
    }
  }
  return lines;
}

export function summarize(plans) {
  const summary = { found: 0, missing: 0, mismatched: 0, fieldsToSet: 0, skippedExisting: 0, unchanged: 0, roleNotFound: 0 };
  for (const plan of plans) {
    if (plan.status === 'missing') summary.missing += 1;
    else if (plan.status === 'type-mismatch') summary.mismatched += 1;
    else {
      summary.found += 1;
      for (const row of plan.rows) {
        if (row.action === 'set') summary.fieldsToSet += 1;
        else if (row.action === 'skip-existing') summary.skippedExisting += 1;
        else if (row.action === 'unchanged') summary.unchanged += 1;
        else summary.roleNotFound += 1;
      }
    }
  }
  return summary;
}
