// A process's command line, as ps prints it, is a sandwright run: the bin or the CLI, then run.
const SANDWRIGHT_RUN = /(?:\/sandwright(?:\.js)?|\bcli\.ts)\s+run(?:\s|$)/;

export const isSandwrightRun = (command: string) => SANDWRIGHT_RUN.test(command);
