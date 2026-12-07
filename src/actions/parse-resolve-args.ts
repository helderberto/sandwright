import { parseDuration } from '#/plan';
import { isId, onlyId } from './parse-action-args.ts';

const USAGE = {
  resolve:
    'Usage: sandwright resolve <run-id...>, --batch <batch-id> or --failed-before <time>, with [--reason "<text>"]',
  unresolve: 'Usage: sandwright unresolve <run-id>',
} as const;

type ResolveTarget =
  | { readonly runIds: readonly string[] }
  | { readonly batchId: string }
  | { readonly failedBeforeMs: number };

export type ResolveArgs = ResolveTarget & { readonly reason: string | null };

// The reason's value is taken whole, even when it starts with a dash.
const takeReason = (argv: readonly string[]) => {
  const at = argv.indexOf('--reason');
  if (at === -1) {
    return { reason: null, rest: argv };
  }
  const reason = argv[at + 1]?.trim() ?? '';
  if (reason === '') {
    throw new Error('--reason needs a text, like --reason "fixed in 0.10.1"');
  }
  return { reason, rest: [...argv.slice(0, at), ...argv.slice(at + 2)] };
};

const parseTarget = (argv: readonly string[]): ResolveTarget => {
  const [flag, ...rest] = argv;
  if (flag === '--batch') {
    return { batchId: onlyId({ argv: rest, usage: USAGE.resolve }) };
  }
  if (flag === '--failed-before') {
    return { failedBeforeMs: parseDuration(onlyId({ argv: rest, usage: USAGE.resolve })) };
  }
  if (argv.length === 0 || !argv.every(isId)) {
    throw new Error(USAGE.resolve);
  }
  return { runIds: argv };
};

export const parseResolveArgs = (argv: readonly string[]): ResolveArgs => {
  const { reason, rest } = takeReason(argv);
  return { ...parseTarget(rest), reason };
};

export const parseUnresolveArgs = (argv: readonly string[]) => ({
  runId: onlyId({ argv, usage: USAGE.unresolve }),
});
