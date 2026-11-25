// Pure helper for scripts/sanity-update-content.mjs. The plan/format helpers are shared from ./sanityImportUk.mjs.

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

function checkFields(fields, where, errors) {
  if (!isPlainObject(fields)) {
    errors.push(`${where}: "fields" must be an object`);
    return;
  }
  for (const [field, value] of Object.entries(fields)) {
    if (typeof value !== 'string' && !Number.isFinite(value) && !isPlainObject(value)) {
      errors.push(`${where}: field "${field}" must be a string, a number or an object`);
    }
  }
}

/**
 * Check that parsed JSON has the import item shape:
 * [{ id, type, fields: { field: string | number | object }, works?: [{ match: { name }, fields: { ... } }] }].
 * A field key may be a dotted path into an object field, e.g. "image.crop".
 * Returns a list of error messages (empty when valid).
 */
export function validateItemsShape(data) {
  if (!Array.isArray(data) || data.length === 0) return ['The JSON must be a non-empty array of items'];
  const errors = [];
  const seenIds = new Set();
  data.forEach((item, index) => {
    if (!isPlainObject(item)) {
      errors.push(`item ${index}: must be an object`);
      return;
    }
    const where = isNonEmptyString(item.id) ? item.id : `item ${index}`;
    if (!isNonEmptyString(item.id)) errors.push(`${where}: "id" must be a non-empty string`);
    else if (seenIds.has(item.id)) errors.push(`${where}: duplicate id`);
    else seenIds.add(item.id);
    if (!isNonEmptyString(item.type)) errors.push(`${where}: "type" must be a non-empty string`);
    checkFields(item.fields, where, errors);
    if (item.works === undefined) return;
    if (!Array.isArray(item.works)) {
      errors.push(`${where}: "works" must be an array`);
      return;
    }
    item.works.forEach((work, workIndex) => {
      const workWhere = `${where} works[${workIndex}]`;
      if (!isPlainObject(work) || !isPlainObject(work.match) || !isNonEmptyString(work.match.name)) {
        errors.push(`${workWhere}: needs "match": { "name": "<current role name>" }`);
        return;
      }
      checkFields(work.fields, workWhere, errors);
    });
  });
  return errors;
}
