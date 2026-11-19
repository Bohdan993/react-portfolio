const UKRAINIAN_LANGUAGE_PREFIX = 'uk';
const UKRAINIAN_FIELD_SUFFIX = 'Uk';

const hasContent = (value) => {
    if (Array.isArray(value)) return value.length > 0;
    return typeof value === 'string' && value.trim().length > 0;
};

// Returns `doc[field + 'Uk']` on the Ukrainian site when the CMS has a value
// for it (non-blank string / non-empty array); otherwise the English field.
export function localize(doc, field, language) {
    if (!doc) return undefined;
    if (typeof language === 'string' && language.startsWith(UKRAINIAN_LANGUAGE_PREFIX)) {
        const ukrainianValue = doc[field + UKRAINIAN_FIELD_SUFFIX];
        if (hasContent(ukrainianValue)) return ukrainianValue;
    }
    return doc[field];
}
