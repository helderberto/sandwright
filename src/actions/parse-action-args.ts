import { isScoreboardWindow, type ScoreboardWindow } from '#/scoreboard';
import { DEFAULT_EXTRA_ITERATIONS } from './constants.ts';

const USAGE = {
  stop: 'Usage: sandwright stop <run-id>, or sandwright stop --batch <batch-id>',
  retry: 'Usage: sandwright retry <run-id>',
  continue: 'Usage: sandwright continue <run-id> [--iterations <n>] [--note <text>]',
  discard: 'Usage: sandwright discard <run-id> [--yes]',
  revert: 'Usage: sandwright revert <run-id>',
  runs: 'Usage: sandwright runs [<run-id>] [--json] | --next [--json] | --stats [--window 1h|24h|7d|all] [--json]',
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

// The value after a flag, and the arguments without the two. Undefined value: the flag is absent.
const takeOption = ({ argv, flag }: { argv: readonly string[]; flag: string }) => {
  const at = argv.indexOf(flag);
  if (at === -1) {
    return { value: undefined, rest: argv };
  }
  const value = argv[at + 1];
  if (value === undefined) {
    throw new Error(USAGE.continue);
  }
  return { value, rest: [...argv.slice(0, at), ...argv.slice(at + 2)] };
};

// The note goes first: its text may look like any flag.
export const parseContinueArgs = (argv: readonly string[]) => {
  const note = takeOption({ argv, flag: '--note' });
  const at = note.rest.indexOf('--iterations');
  const iterations = at === -1 ? DEFAULT_EXTRA_ITERATIONS : parseIterations(note.rest[at + 1]);
  const rest = at === -1 ? note.rest : [...note.rest.slice(0, at), ...note.rest.slice(at + 2)];
  return {
    runId: onlyId({ argv: rest, usage: USAGE.continue }),
    iterations,
    ...(note.value === undefined ? {} : { note: note.value }),
  };
};

export const parseDiscardArgs = (argv: readonly string[]) => {
  const rest = argv.filter((arg) => arg !== '--yes');
  return { runId: onlyId({ argv: rest, usage: USAGE.discard }), yes: rest.length < argv.length };
};

export const parseRevertArgs = (argv: readonly string[]) => ({
  runId: onlyId({ argv, usage: USAGE.revert }),
});

const DEFAULT_STATS_WINDOW: ScoreboardWindow = '7d';

const statsWindow = (argv: readonly string[]) => {
  const at = argv.indexOf('--window');
  if (at === -1) {
    return { window: DEFAULT_STATS_WINDOW, rest: argv };
  }
  const value = argv[at + 1];
  if (value === undefined || !isScoreboardWindow(value)) {
    throw new Error(USAGE.runs);
  }
  return { window: value, rest: [...argv.slice(0, at), ...argv.slice(at + 2)] };
};

export const parseRunsArgs = (argv: readonly string[]) => {
  const json = argv.includes('--json');
  const next = argv.includes('--next');
  const stats = argv.includes('--stats');
  const { window, rest: unwindowed } = statsWindow(argv);
  const rest = unwindowed.filter((arg) => !['--json', '--next', '--stats'].includes(arg));
  const base = { json, next, stats, window };
  if (rest.length === 0) {
    if ((next && stats) || (!stats && argv.includes('--window'))) {
      throw new Error(USAGE.runs);
    }
    return { ...base, runId: null };
  }
  if (next || stats) {
    throw new Error(USAGE.runs);
  }
  return { ...base, runId: onlyId({ argv: rest, usage: USAGE.runs }) };
};
