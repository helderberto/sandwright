import {
  addCommand,
  cleanCommand,
  COMMAND,
  commandHelp,
  configCommand,
  completionCommand,
  continueCommand,
  dashboardCommand,
  discardCommand,
  revertCommand,
  doctorCommand,
  healthCommand,
  evalCommand,
  HELP_ARGS,
  initCommand,
  labelsCommand,
  mcpCommand,
  queueCommand,
  resolveCommand,
  resumeCommand,
  retryCommand,
  runCommand,
  runsCommand,
  serviceCommand,
  statusCommand,
  statuslineCommand,
  stopCommand,
  triageCommand,
  unresolveCommand,
  updateCommand,
  USAGE,
  watchCommand,
} from '#/commands';

const isHelp = (arg: string) => HELP_ARGS.some((help) => help === arg);

const main = async ([command, ...rest]: string[]) => {
  if ([command, ...rest].some((arg) => arg !== undefined && isHelp(arg))) {
    console.log(commandHelp(command) ?? USAGE);
    return 0;
  }
  if (command === COMMAND.run) {
    return runCommand(rest);
  }
  if (command === COMMAND.init) {
    return initCommand(rest);
  }
  if (command === COMMAND.add) {
    return addCommand(rest);
  }
  if (command === COMMAND.labels) {
    return labelsCommand(rest);
  }
  if (command === COMMAND.config) {
    return configCommand(rest);
  }
  if (command === COMMAND.dashboard) {
    return dashboardCommand(rest);
  }
  if (command === COMMAND.doctor) {
    return doctorCommand(rest);
  }
  if (command === COMMAND.health) {
    return healthCommand(rest);
  }
  if (command === COMMAND.update) {
    return updateCommand();
  }
  if (command === COMMAND.clean) {
    return cleanCommand(rest);
  }
  if (command === COMMAND.mcp) {
    return mcpCommand(rest);
  }
  if (command === COMMAND.runs) {
    return runsCommand(rest);
  }
  if (command === COMMAND.status) {
    return statusCommand(rest);
  }
  if (command === COMMAND.stop) {
    return stopCommand(rest);
  }
  if (command === COMMAND.retry) {
    return retryCommand(rest);
  }
  if (command === COMMAND.continue) {
    return continueCommand(rest);
  }
  if (command === COMMAND.triage) {
    return triageCommand(rest);
  }
  if (command === COMMAND.discard) {
    return discardCommand(rest);
  }
  if (command === COMMAND.revert) {
    return revertCommand(rest);
  }
  if (command === COMMAND.resolve) {
    return resolveCommand(rest);
  }
  if (command === COMMAND.resume) {
    return resumeCommand(rest);
  }
  if (command === COMMAND.service) {
    return serviceCommand(rest);
  }
  if (command === COMMAND.statusline) {
    return statuslineCommand(rest);
  }
  if (command === COMMAND.completion) {
    return completionCommand(rest);
  }
  if (command === COMMAND.watch) {
    return watchCommand(rest);
  }
  if (command === COMMAND.queue) {
    return queueCommand(rest);
  }
  if (command === COMMAND.eval) {
    return evalCommand(rest);
  }
  if (command === COMMAND.unresolve) {
    return unresolveCommand(rest);
  }
  if (command !== undefined) {
    console.error(`Unknown command: ${command}\n`);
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
