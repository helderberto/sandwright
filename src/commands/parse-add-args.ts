import type { InitArgs } from '#/init';

export interface AddArgs extends InitArgs {
  readonly target: string;
}

const USAGE = 'Usage: sandwright add <path|url> [--yes] [--dry-run]';

export const parseAddArgs = (argv: readonly string[]): AddArgs => {
  const unknown = argv.find((arg) => arg.startsWith('-') && arg !== '--yes' && arg !== '--dry-run');
  if (unknown !== undefined) {
    throw new Error(`Unknown add option: ${unknown}. ${USAGE}`);
  }
  const target = argv.find((arg) => !arg.startsWith('-'));
  if (target === undefined) {
    throw new Error(USAGE);
  }
  return { target, yes: argv.includes('--yes'), dryRun: argv.includes('--dry-run') };
};
