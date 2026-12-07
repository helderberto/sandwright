const USAGE = 'Usage: sandwright status [--once]';

export const parseStatusArgs = (argv: readonly string[]) => {
  const rest = argv.filter((arg) => arg !== '--once');
  if (rest.length > 0) {
    throw new Error(USAGE);
  }
  return { once: rest.length < argv.length };
};
