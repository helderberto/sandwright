import { DEFAULT_EXTRA_ITERATIONS } from './constants.ts';

const USAGE = {
  stop: 'Usage: sandwright stop <run-id>, or sandwright stop --batch <batch-id>',
  retry: 'Usage: sandwright retry <run-id>',
  continue: 'Usage: sandwright continue <run-id> [--iterations <n>]',
  discard: 'Usage: sandwright discard <run-id> [--yes]',
  runs: 'Usage: sandwright runs [<run-id> | --json | --next [--json]]',
} as const;

export const isId = (arg: string | undefined): arg is string =>
  arg !== undefined && !arg.startsWith('-');

// The one id an action takes, and nothing else.
export const onlyId = ({ argv, usage }: { argv: readonly string[]; usage: string }) => {
  const [id, ...rest] = argv;
  if (!isId(id) || rest.length > 0) {
    throw new Error(usage);
  }
  return id;
};

export const parseStopArgs = (
  argv: readonly string[],
): { readonly runId: string } | { readonly batchId: string } => {
  if (argv[0] === '--batch') {
    return { batchId: onlyId({ argv: argv.slice(1), usage: USAGE.stop }) };
  }
  return { runId: onlyId({ argv, usage: USAGE.stop }) };
};

export const parseRetryArgs = (argv: readonly string[]) => ({
  runId: onlyId({ argv, usage: USAGE.retry }),
});

const parseIterations = (value: string | undefined) => {
  const n = Number(value);
  if (value === undefined || !Number.isInteger(n) || n < 1) {
    throw new Error(`--iterations needs a whole number of 1 or more, got "${value ?? ''}"`);
  }
  return n;
};

export const parseContinueArgs = (argv: readonly string[]) => {
  const at = argv.indexOf('--iterations');
  if (at === -1) {
    return { runId: onlyId({ argv, usage: USAGE.continue }), iterations: DEFAULT_EXTRA_ITERATIONS };
  }
  const iterations = parseIterations(argv[at + 1]);
  const rest = [...argv.slice(0, at), ...argv.slice(at + 2)];
  return { runId: onlyId({ argv: rest, usage: USAGE.continue }), iterations };
};

export const parseDiscardArgs = (argv: readonly string[]) => {
  const rest = argv.filter((arg) => arg !== '--yes');
  return { runId: onlyId({ argv: rest, usage: USAGE.discard }), yes: rest.length < argv.length };
};

export const parseRunsArgs = (argv: readonly string[]) => {
  const json = argv.includes('--json');
  const next = argv.includes('--next');
  const rest = argv.filter((arg) => arg !== '--json' && arg !== '--next');
  if (rest.length === 0) {
    return { json, next, runId: null };
  }
  if (json || next) {
    throw new Error(USAGE.runs);
  }
  return { json, next, runId: onlyId({ argv: rest, usage: USAGE.runs }) };
};
