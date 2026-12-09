import { readFile } from 'node:fs/promises';
import { withSettingsTable } from '#/config';

describe('docs/configuration.md', () => {
  it('holds the settings table the schema generates: run npm run docs:settings', async () => {
    const doc = await readFile('docs/configuration.md', 'utf8');

    expect(doc).toBe(withSettingsTable(doc));
  });
});
