import { readFile, writeFile } from 'node:fs/promises';
import { withSettingsTable } from '#/config';

const DOC = 'docs/configuration.md';

await writeFile(DOC, withSettingsTable(await readFile(DOC, 'utf8')));
