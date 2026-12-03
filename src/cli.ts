import { initCommand, runCommand, USAGE } from '#/commands';

const main = async ([command, ...rest]: string[]) => {
  if (command === 'run') {
    return runCommand(rest);
  }
  if (command === 'init') {
    return initCommand();
  }
  console.error(USAGE);
  return 1;
};

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
