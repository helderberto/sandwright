const USAGE = 'Usage: sandwright status [--json | --watch]';

// --once was the way to print and exit before that became the default. It stays, hidden.
const FLAGS = ['--json', '--watch', '--once'];

export const parseStatusArgs = (argv: readonly string[]) => {
  const json = argv.includes('--json');
  const watch = argv.includes('--watch');
  if (argv.some((arg) => !FLAGS.includes(arg)) || (json && watch)) {
    throw new Error(USAGE);
  }
  return { json, watch };
};
