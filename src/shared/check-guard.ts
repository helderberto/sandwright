import { matchesGlob } from 'node:path';
import { CHECK_SCRIPTS, CHECK_TOOL_CONFIGS, PROJECT_FILE } from './constants.ts';

type Scripts = Readonly<Record<string, string>>;

// npm test, npm run lint, pnpm run lint, yarn lint, bun run test: the script name each runs.
const SCRIPT_CALL = /\b(?:npm|pnpm|yarn|bun)\s+(?:run(?:-script)?\s+)?([\w:.-]+)/g;

const entriesOf = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.entries(value) : [];

const field = ({ value, key }: { value: unknown; key: string }) =>
  entriesOf(value).find(([name]) => name === key)?.[1];

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : null;

const scriptsOf = (manifest: unknown): Scripts =>
  Object.fromEntries(
    entriesOf(field({ value: manifest, key: 'scripts' })).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );

const called = ({ command, scripts }: { command: string; scripts: Scripts }) =>
  [...command.matchAll(SCRIPT_CALL)]
    .flatMap(([, name = '']) => [`pre${name}`, name, `post${name}`])
    .filter((name) => Object.hasOwn(scripts, name));

const reach = ({
  names,
  scripts,
}: {
  names: readonly string[];
  scripts: Scripts;
}): readonly string[] => {
  const next = [
    ...new Set(names.flatMap((name) => called({ command: scripts[name] ?? '', scripts }))),
  ].filter((name) => !names.includes(name));
  return next.length === 0 ? names : reach({ names: [...names, ...next], scripts });
};

// The paths that define the checks, as globs, and the package.json scripts the checks run.
// It reads raw JSON, so the guard hook and the publish hold work it out the same way.
export const checkGuard = ({ config, manifest }: { config: unknown; manifest: unknown }) => {
  const checks =
    strings(field({ value: config, key: 'checks' })) ??
    CHECK_SCRIPTS.map((name) => `npm run ${name}`);
  const scripts = scriptsOf(manifest);
  const reached = reach({
    names: [...new Set(checks.flatMap((command) => called({ command, scripts })))],
    scripts,
  });
  const commands = [...checks, ...reached.map((name) => scripts[name])].join('\n');
  const tools = Object.entries(CHECK_TOOL_CONFIGS)
    .filter(([tool]) => new RegExp(String.raw`\b${tool}\b`).test(commands))
    .flatMap(([, paths]) => paths);
  const extra = strings(field({ value: config, key: 'checkGuard' })) ?? [];
  return { paths: [PROJECT_FILE, ...tools, ...extra], scripts: reached };
};

// path: relative to the repo, with forward slashes.
export const isGuardedPath = ({ path, paths }: { path: string; paths: readonly string[] }) =>
  paths.some((glob) => matchesGlob(path, glob));

// The first script a check runs whose command differs between the two package.json.
export const changedCheckScript = ({
  scripts,
  before,
  after,
}: {
  scripts: readonly string[];
  before: unknown;
  after: unknown;
}) => scripts.find((name) => scriptsOf(before)[name] !== scriptsOf(after)[name]) ?? null;
