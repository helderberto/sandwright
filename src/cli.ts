import {
  cleanCommand,
  COMMAND,
  dashboardCommand,
  doctorCommand,
  HELP_ARGS,
  initCommand,
  mcpCommand,
  runCommand,
  USAGE,
} from '#/commands';

const isHelp = (arg: string) => HELP_ARGS.some((help) => help === arg);

const main = async ([command, ...rest]: string[]) => {
  if ([command, ...rest].some((arg) => arg !== undefined && isHelp(arg))) {
    console.log(USAGE);
    return 0;
  }
  if (command === COMMAND.run) {
    return runCommand(rest);
  }
  if (command === COMMAND.init) {
    return initCommand();
  }
  if (command === COMMAND.dashboard) {
    return dashboardCommand(rest);
  }
  if (command === COMMAND.doctor) {
    return doctorCommand(rest);
  }
  if (command === COMMAND.clean) {
    return cleanCommand(rest);
  }
  if (command === COMMAND.mcp) {
    return mcpCommand(rest);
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
