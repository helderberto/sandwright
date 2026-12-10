import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { notesOf } from './notes-of.ts';
import { releaseVersionOf } from './release-commit.ts';

const subject = process.argv[2] ?? '';
const version = releaseVersionOf(subject);
const output = process.env.GITHUB_OUTPUT;

if (version === null) {
  console.log('The head is not a release commit.');
} else {
  const notes = notesOf({ changelog: await readFile('CHANGELOG.md', 'utf8'), version });
  if (notes === null) {
    throw new Error(`CHANGELOG.md has no section for ${version}`);
  }
  const notesFile = join(tmpdir(), `release-notes-${version}.md`);
  await writeFile(notesFile, `${notes}\n`);
  console.log(`Publish v${version}`);
  if (output) {
    await appendFile(output, `version=${version}\nnotes-file=${notesFile}\n`);
  }
}
