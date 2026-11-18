import { readFileSync } from 'fs';
import { resolve } from 'path';
import { EASE_EMPHASIS } from './motion';

describe('EASE_EMPHASIS', () => {
  it('matches the --ease-emphasis token in index.css', () => {
    const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');
    const match = css.match(/--ease-emphasis:\s*cubic-bezier\(([^)]+)\)/);

    expect(match).not.toBeNull();
    expect(match[1].split(',').map(Number)).toEqual(EASE_EMPHASIS);
  });
});
