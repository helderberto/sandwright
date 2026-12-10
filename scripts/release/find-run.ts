import { readFileSync } from 'node:fs';
import { runOf } from './run-of.ts';

const sha = process.argv[2] ?? '';
const runs = JSON.parse(readFileSync(0, 'utf8'));
const id = runOf({ runs, sha });
if (id !== null) {
  console.log(id);
}
