const USAGE = 'Usage: sandwright status [--once | --json | --watch]';

const FLAGS = ['--json', '--watch', '--once'];

export const parseStatusArgs = (argv: readonly string[]) => {
  const json = argv.includes('--json');
  const watch = argv.includes('--watch');
  const once = argv.includes('--once');
  if (argv.some((arg) => !FLAGS.includes(arg)) || (json && watch)) {
    throw new Error(USAGE);
  }
  return { json, watch, once };
};
