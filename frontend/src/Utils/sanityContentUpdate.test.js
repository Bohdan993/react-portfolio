import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildPlan, validateFieldNames } from '../../../scripts/lib/sanityImportUk.mjs';
import { validateItemsShape } from '../../../scripts/lib/sanityContentUpdate.mjs';

const repoRoot = join(__dirname, '..', '..', '..');
const readRepoFile = (...parts) => readFileSync(join(repoRoot, ...parts), 'utf8');
const data = JSON.parse(readRepoFile('docs', 'sanity-content-update.json'));
const itemById = (id) => data.find((entry) => entry.id === id);

const readSchemas = () => {
    const folder = join(repoRoot, 'backend', 'schemas');
    return Object.fromEntries(
        readdirSync(folder)
            .filter((file) => file.endsWith('.js') && file !== 'schema.js')
            .map((file) => [file.replace(/\.js$/, ''), readFileSync(join(folder, file), 'utf8')]),
    );
};

describe('docs/sanity-content-update.json', () => {
    test('has the import item shape', () => {
        expect(validateItemsShape(data)).toEqual([]);
    });

    test('only uses field names declared in the Studio schemas', () => {
        expect(validateFieldNames(data, readSchemas())).toEqual([]);
    });

    test('never changes the English year or company of an experience', () => {
        const experiences = data.filter((entry) => entry.type === 'experiences');
        expect(experiences).toHaveLength(3);
        for (const entry of experiences) {
            expect(Object.keys(entry.fields)).toEqual(['yearUk']);
            for (const work of entry.works) expect(Object.keys(work.fields)).not.toContain('company');
        }
    });

    test('writes experience descriptions as "- " bullet lines', () => {
        for (const entry of data.filter((item) => item.type === 'experiences')) {
            const { description, descriptionUk } = entry.works[0].fields;
            for (const text of [description, descriptionUk]) {
                expect(text.split('\n').every((line) => line.startsWith('- '))).toBe(true);
            }
        }
    });
});

describe('buildPlan with the content update', () => {
    const roleRename = itemById('HeCWbHWD5tDI8jP5AFkqHr');
    const about = itemById('a36169db-3d30-4f2b-8e47-05be46e64225');
    const docs = {
        HeCWbHWD5tDI8jP5AFkqHr: {
            _id: 'HeCWbHWD5tDI8jP5AFkqHr',
            _type: 'experiences',
            year: '2025 - Present',
            works: [{ _key: 'k1', name: 'Front End Developer', company: 'Norml Studio', description: '- Old bullet.' }],
        },
        'a36169db-3d30-4f2b-8e47-05be46e64225': {
            _id: 'a36169db-3d30-4f2b-8e47-05be46e64225',
            _type: 'abouts',
            title: 'CMS & Performance',
            description: 'Old description.',
        },
    };

    test('renames a role matched by its old English name when overwriting', () => {
        const [plan] = buildPlan([roleRename], docs, { overwrite: true });
        expect(plan.set).toEqual({
            yearUk: '2025 – дотепер',
            'works[_key=="k1"].name': 'Front-End & WordPress Developer',
            'works[_key=="k1"].nameUk': 'Фронтенд і WordPress розробник',
            'works[_key=="k1"].description': roleRename.works[0].fields.description,
            'works[_key=="k1"].descriptionUk': roleRename.works[0].fields.descriptionUk,
        });
    });

    test('skips filled English fields without --overwrite and still sets the empty Uk fields', () => {
        const [rolePlan, aboutPlan] = buildPlan([roleRename, about], docs);
        expect(Object.keys(rolePlan.set)).toEqual(['yearUk', 'works[_key=="k1"].nameUk', 'works[_key=="k1"].descriptionUk']);
        expect(Object.keys(aboutPlan.set)).toEqual(['titleUk', 'descriptionUk', 'order']);
        const skipped = aboutPlan.rows.filter((row) => row.action === 'skip-existing').map((row) => row.field);
        expect(skipped).toEqual(['title', 'description']);
    });

    test('treats an existing number as filled: keeps it without --overwrite, replaces it with', () => {
        const doc = { ...docs['a36169db-3d30-4f2b-8e47-05be46e64225'], order: 3 };
        const orderRow = (options) =>
            buildPlan([about], { [about.id]: doc }, options)[0].rows.find((row) => row.field === 'order');
        expect(orderRow().action).toBe('skip-existing');
        expect(orderRow({ overwrite: true }).action).toBe('set');
    });
});

describe('about card order', () => {
    test('numbers the cards Custom WordPress, Frontend, APIs, Full Ownership', () => {
        const titles = data
            .filter((entry) => entry.type === 'abouts')
            .sort((a, b) => a.fields.order - b.fields.order)
            .map((entry) => entry.fields.title);
        expect(titles).toEqual(['Custom WordPress', 'Frontend Development', 'APIs & Integrations', 'Full Ownership']);
    });
});

describe('validateItemsShape', () => {
    const valid = { id: 'a', type: 'abouts', fields: { title: 'x' } };

    test('rejects anything but a non-empty array', () => {
        expect(validateItemsShape({ documents: [] })).toHaveLength(1);
        expect(validateItemsShape([])).toHaveLength(1);
    });

    test('rejects a missing id, a missing type and duplicate ids', () => {
        expect(validateItemsShape([{ type: 'abouts', fields: {} }])).toHaveLength(1);
        expect(validateItemsShape([{ id: 'a', fields: {} }])).toHaveLength(1);
        expect(validateItemsShape([valid, valid])).toEqual(['a: duplicate id']);
    });

    test('rejects field values that are neither strings nor finite numbers', () => {
        expect(validateItemsShape([{ ...valid, fields: { title: ['x'] } }])).toHaveLength(1);
        expect(validateItemsShape([{ ...valid, fields: { order: Number.NaN } }])).toHaveLength(1);
    });

    test('accepts a number field such as order', () => {
        expect(validateItemsShape([{ ...valid, fields: { order: 1 } }])).toEqual([]);
    });

    test('rejects a role without match.name', () => {
        expect(validateItemsShape([{ ...valid, works: [{ match: {}, fields: {} }] }])).toHaveLength(1);
    });

    test('accepts a document with roles', () => {
        expect(validateItemsShape([{ ...valid, works: [{ match: { name: 'Dev' }, fields: { nameUk: 'Розробник' } }] }])).toEqual([]);
    });
});
