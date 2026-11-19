import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
    buildDocPlan,
    buildPlan,
    formatPlan,
    hasDraft,
    parseArgs,
    parseMarkdown,
    summarize,
    validateFieldNames,
} from '../../../scripts/lib/sanityImportUk.mjs';

const repoRoot = join(__dirname, '..', '..', '..');
const readRepoFile = (...parts) => readFileSync(join(repoRoot, ...parts), 'utf8');
const data = JSON.parse(readRepoFile('docs', 'sanity-ukrainian-content.json'));

const readSchemas = () => {
    const folder = join(repoRoot, 'backend', 'schemas');
    return Object.fromEntries(
        readdirSync(folder)
            .filter((file) => file.endsWith('.js') && file !== 'schema.js')
            .map((file) => [file.replace(/\.js$/, ''), readFileSync(join(folder, file), 'utf8')]),
    );
};

describe('docs/sanity-ukrainian-content.json', () => {
    test('is marked as a draft', () => {
        expect(data._note).toMatch(/DRAFT/);
    });

    test('only uses field names declared in the Studio schemas', () => {
        expect(validateFieldNames(data.documents, readSchemas())).toEqual([]);
    });

    test('is in sync with the markdown it is generated from', () => {
        const { items } = parseMarkdown(readRepoFile('docs', 'sanity-ukrainian-content.md'));
        expect(data.documents).toEqual(items);
    });

    test('has no duplicate document ids', () => {
        const ids = data.documents.map((entry) => entry.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('validateFieldNames', () => {
    const schemas = { abouts: "{ name: 'titleUk' }", workExperience: "{ name: 'nameUk' }" };

    test('reports a typo in a document field', () => {
        const items = [{ id: 'a', type: 'abouts', fields: { titelUk: 'x' } }];
        expect(validateFieldNames(items, schemas)).toHaveLength(1);
    });

    test('reports a typo in a role field', () => {
        const items = [{ id: 'a', type: 'abouts', fields: {}, works: [{ match: { name: 'n' }, fields: { nameUK: 'x' } }] }];
        expect(validateFieldNames(items, schemas)).toHaveLength(1);
    });

    test('accepts declared fields', () => {
        const items = [{ id: 'a', type: 'abouts', fields: { titleUk: 'x' }, works: [{ match: { name: 'n' }, fields: { nameUk: 'x' } }] }];
        expect(validateFieldNames(items, schemas)).toEqual([]);
    });
});

describe('buildDocPlan', () => {
    const item = { id: 'a1', type: 'abouts', fields: { titleUk: 'Нове', descriptionUk: 'Опис' } };

    test('marks a document that does not exist as missing', () => {
        expect(buildDocPlan(item, undefined).status).toBe('missing');
    });

    test('flags a document of the wrong type without writing anything', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'works' });
        expect(plan.status).toBe('type-mismatch');
        expect(plan.set).toEqual({});
    });

    test('sets empty and missing Uk fields', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'abouts', titleUk: '' });
        expect(plan.set).toEqual({ titleUk: 'Нове', descriptionUk: 'Опис' });
    });

    test('does not overwrite a filled Uk field by default', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'abouts', titleUk: 'Старе' });
        expect(plan.set).toEqual({ descriptionUk: 'Опис' });
        expect(plan.rows.find((row) => row.field === 'titleUk').action).toBe('skip-existing');
    });

    test('overwrites a filled Uk field when asked', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'abouts', titleUk: 'Старе' }, { overwrite: true });
        expect(plan.set.titleUk).toBe('Нове');
    });

    test('reports an identical value as unchanged', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'abouts', titleUk: 'Нове' });
        expect(plan.set).toEqual({ descriptionUk: 'Опис' });
        expect(plan.rows.find((row) => row.field === 'titleUk').action).toBe('unchanged');
    });

    test('never targets English fields', () => {
        const plan = buildDocPlan(item, { _id: 'a1', _type: 'abouts', title: 'English' });
        expect(Object.keys(plan.set).every((path) => path.endsWith('Uk'))).toBe(true);
    });

    describe('experience roles', () => {
        const experience = {
            id: 'e1',
            type: 'experiences',
            fields: { yearUk: 'Рік' },
            works: [{ match: { name: 'Developer' }, fields: { nameUk: 'Розробник' } }],
        };

        test('addresses the role by its _key', () => {
            const doc = { _id: 'e1', _type: 'experiences', works: [{ _key: 'k1', name: 'Other' }, { _key: 'k2', name: 'Developer' }] };
            expect(buildDocPlan(experience, doc).set).toEqual({ yearUk: 'Рік', 'works[_key=="k2"].nameUk': 'Розробник' });
        });

        test('falls back to the index when the role has no _key', () => {
            const doc = { _id: 'e1', _type: 'experiences', works: [{ name: 'Developer' }] };
            expect(buildDocPlan(experience, doc).set['works[0].nameUk']).toBe('Розробник');
        });

        test('reports a role that is not in the document and writes nothing for it', () => {
            const doc = { _id: 'e1', _type: 'experiences', works: [{ _key: 'k1', name: 'Changed' }] };
            const plan = buildDocPlan(experience, doc);
            expect(plan.set).toEqual({ yearUk: 'Рік' });
            expect(summarize([plan]).roleNotFound).toBe(1);
        });
    });
});

describe('plan helpers', () => {
    const items = [
        { id: 'a1', type: 'abouts', fields: { titleUk: 'Нове' } },
        { id: 'a2', type: 'abouts', fields: { titleUk: 'Інше' } },
    ];
    const docs = { a1: { _id: 'a1', _type: 'abouts' }, 'drafts.a1': { _id: 'drafts.a1', _type: 'abouts' } };

    test('summarizes found and missing documents', () => {
        const summary = summarize(buildPlan(items, docs));
        expect(summary).toMatchObject({ found: 1, missing: 1, fieldsToSet: 1 });
    });

    test('formats missing documents and new fields', () => {
        const lines = formatPlan(buildPlan(items, docs), { a1: items[0], a2: items[1] });
        expect(lines[0]).toContain('(empty) -> "Нове"');
        expect(lines[1]).toContain('document not found');
    });

    test('detects an existing draft', () => {
        expect(hasDraft('a1', docs)).toBe(true);
        expect(hasDraft('a2', docs)).toBe(false);
    });
});

describe('parseArgs', () => {
    test('is a dry run by default', () => {
        expect(parseArgs([])).toMatchObject({ apply: false, overwrite: false, only: null, errors: [] });
    });

    test('reads flags and --only', () => {
        expect(parseArgs(['--apply', '--overwrite', '--only', 'abc'])).toMatchObject({ apply: true, overwrite: true, only: 'abc' });
    });

    test('reports unknown flags and a missing --only value', () => {
        expect(parseArgs(['--nope']).errors).toHaveLength(1);
        expect(parseArgs(['--only']).errors).toHaveLength(1);
    });
});
