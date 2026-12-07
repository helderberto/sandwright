// The scripts Sandcastle's templates verify with, in the order a fast failure comes first.
const CHECK_SCRIPTS = ['typecheck', 'test'] as const;

// The first lockfile found picks the package manager; with none, npm.
const RUNNERS = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
] as const;

// What `npm init` writes as the test script. It always fails, so it checks nothing.
const PLACEHOLDER_TEST = /no test specified/;

export const LOCKFILES = RUNNERS.map(([lockfile]) => lockfile);

const runnerFor = (lockfiles: readonly string[]) =>
  RUNNERS.find(([lockfile]) => lockfiles.includes(lockfile))?.[1] ?? 'npm';

const isRealScript = (script: string | undefined) =>
  script !== undefined && !PLACEHOLDER_TEST.test(script);

// What runs a run's new test files when the config sets no testCommand: the test script, if any.
export const defaultTestCommand = ({
  scripts,
  lockfiles,
}: {
  scripts: Readonly<Record<string, string>>;
  lockfiles: readonly string[];
}) => (isRealScript(scripts.test) ? `${runnerFor(lockfiles)} run test -- {files}` : null);

// The checks a project gets when its config sets none: its typecheck and test scripts.
export const defaultChecks = ({
  scripts,
  lockfiles,
}: {
  scripts: Readonly<Record<string, string>>;
  lockfiles: readonly string[];
}) => {
  const runner = runnerFor(lockfiles);
  return CHECK_SCRIPTS.filter((name) => isRealScript(scripts[name])).map(
    (name) => `${runner} run ${name}`,
  );
};
