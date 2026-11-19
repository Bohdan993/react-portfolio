import { localize } from './localize';

describe('localize', () => {
    const doc = { title: 'Hello', titleUk: 'Привіт', tags: ['a'], tagsUk: ['б'], note: 'Note' };

    test('returns the Ukrainian value when the language is uk and it is filled', () => {
        expect(localize(doc, 'title', 'uk')).toBe('Привіт');
    });

    test('accepts regional Ukrainian language codes', () => {
        expect(localize(doc, 'title', 'uk-UA')).toBe('Привіт');
    });

    test('returns English when the language is en', () => {
        expect(localize(doc, 'title', 'en')).toBe('Hello');
    });

    test('returns English when the language is missing', () => {
        expect(localize(doc, 'title', undefined)).toBe('Hello');
    });

    test('falls back to English when the Uk field is missing', () => {
        expect(localize(doc, 'note', 'uk')).toBe('Note');
    });

    test.each([['empty string', ''], ['blank string', '   '], ['null', null], ['empty array', []]])(
        'falls back to English when the Uk field is %s',
        (_label, value) => {
            const source = { title: 'Hello', titleUk: value };
            expect(localize(source, 'title', 'uk')).toBe('Hello');
        },
    );

    test('returns the Ukrainian array when it is non-empty', () => {
        expect(localize(doc, 'tags', 'uk')).toEqual(['б']);
    });

    test('falls back to the English array when the Uk array is empty', () => {
        expect(localize({ tags: ['a'], tagsUk: [] }, 'tags', 'uk')).toEqual(['a']);
    });

    test('returns undefined for a missing document', () => {
        expect(localize(undefined, 'title', 'uk')).toBeUndefined();
    });
});
