export const parseResumeArgs = (argv: readonly string[]) => {
  if (argv.some((arg) => arg !== '--yes')) {
    throw new Error('Usage: sandwright resume [--yes]');
  }
  return { yes: argv.length > 0 };
};
