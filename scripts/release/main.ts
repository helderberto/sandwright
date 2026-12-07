import { appendFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { cutRelease } from './index.ts';

const release = await cutRelease({
  dir: process.cwd(),
  date: new Date().toISOString().slice(0, 10),
});
const output = process.env.GITHUB_OUTPUT;

if (release === null) {
  console.log('No fragment in changes/ and nothing under [Unreleased]: no release.');
} else {
  const notesFile = join(tmpdir(), `release-notes-${release.version}.md`);
  await writeFile(notesFile, `${release.notes}\n`);
  console.log(`Release v${release.version}`);
  if (output) {
    await appendFile(output, `version=${release.version}\nnotes-file=${notesFile}\n`);
  }
}
