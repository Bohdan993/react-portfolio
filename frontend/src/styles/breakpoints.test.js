import { readFileSync } from 'fs';
import { describe, expect, test } from 'vitest';

const read = (name) => readFileSync(`${__dirname}/${name}`, 'utf8');
const scale = ['sm', 'md', 'lg', 'xl', 'xxl', 'xxxl'];
const cssValue = (name) => read('../index.css').match(new RegExp(String.raw`--breakpoint-${name}:\s*([\d.]+)rem`))[1];
const scssValue = (name) => read('_breakpoints.scss').match(new RegExp(String.raw`\$breakpoint-${name}:\s*([\d.]+)rem`))[1];

describe('Sass breakpoint partial', () => {
    test.each(scale)('the %s step equals --breakpoint-%s in index.css', (name) => {
        expect(scssValue(name)).toBe(cssValue(name));
    });

    test('follows the Bootstrap 5 scale up to xxl', () => {
        const px = { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 };

        Object.entries(px).forEach(([name, value]) => {
            expect(Number(scssValue(name)) * 16).toBe(value);
        });
    });
});
