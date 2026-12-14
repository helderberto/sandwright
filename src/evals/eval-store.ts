import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { EvalCase, EvalResult } from './types.ts';

const casesDir = (repo: string) => join(repo, '.sandwright', 'evals', 'cases');
const resultsDir = (repo: string) => join(repo, '.sandwright', 'evals', 'results');

const jsonFiles = async (dir: string) =>
  (await readdir(dir).catch(() => [] as string[])).filter((name) => name.endsWith('.json')).sort();

const readAll = async <Item>(dir: string): Promise<readonly Item[]> =>
  Promise.all(
    (await jsonFiles(dir)).map(
      async (name) => JSON.parse(await readFile(join(dir, name), 'utf8')) as Item,
    ),
  );

const write = async ({ dir, name, value }: { dir: string; name: string; value: object }) => {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), `${JSON.stringify(value, null, 2)}\n`);
};

export const saveCase = ({ repo, frozen }: { repo: string; frozen: EvalCase }) =>
  write({
    dir: casesDir(repo),
    name: `${String(frozen.issue.number).padStart(6, '0')}.json`,
    value: frozen,
  });

export const readCases = async (repo: string) =>
  (await readAll<EvalCase>(casesDir(repo))).toSorted((a, b) => a.issue.number - b.issue.number);

// Named by version and time, so every run is kept and a version's runs sit together.
export const saveResult = ({ repo, result }: { repo: string; result: EvalResult }) =>
  write({
    dir: resultsDir(repo),
    name: `${result.version}-${result.at.replaceAll(':', '-')}.json`,
    value: result,
  });

export const lastResult = async (repo: string): Promise<EvalResult | null> =>
  (await readAll<EvalResult>(resultsDir(repo)))
    .toSorted((a, b) => a.at.localeCompare(b.at))
    .at(-1) ?? null;
