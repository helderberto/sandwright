import { resolve } from 'node:path';
import { CONTINUE, QUEUE_USAGE } from './constants.ts';
import type { QueueArgs } from './types.ts';

const usage = () => new Error(QUEUE_USAGE);

// The queue belongs to a repo, so --repo picks the queue and stays out of the batch.
const takeRepo = ({ argv, cwd }: { argv: readonly string[]; cwd: string }) => {
  const at = argv.indexOf('--repo');
  if (at === -1) {
    return { repo: cwd, rest: argv };
  }
  const value = argv[at + 1];
  if (value === undefined) {
    throw usage();
  }
  return { repo: resolve(cwd, value), rest: [...argv.slice(0, at), ...argv.slice(at + 2)] };
};

const batchArgv = (argv: readonly string[]) => {
  const [flag, ...rest] = argv;
  if (flag === '--issues' || flag === '--pr') {
    return ['run', ...argv];
  }
  if (flag === '--continue' && rest[0] !== undefined) {
    return [CONTINUE, ...rest];
  }
  throw usage();
};

export const parseQueueArgs = ({
  argv,
  cwd,
}: {
  argv: readonly string[];
  cwd: string;
}): QueueArgs => {
  const { repo, rest } = takeRepo({ argv, cwd });
  const [action, ...args] = rest;
  if (action === undefined) {
    return { action: 'list', repo };
  }
  if (action === 'add') {
    return { action, repo, argv: batchArgv(args) };
  }
  if (action === 'rm' && args.length === 1 && args[0] !== undefined) {
    return { action, repo, id: args[0] };
  }
  if (action === 'run' && args.length === 0) {
    return { action, repo };
  }
  throw usage();
};
