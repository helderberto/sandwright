// A process's command line, as ps prints it, is a sandwright run: the bin or the CLI, then run.
// sandwright watch owns the batch of each project it covers, so it counts too.
const SANDWRIGHT_RUN = /(?:\/sandwright(?:\.js)?|\bcli\.ts)\s+(?:run|watch)(?:\s|$)/;

export const isSandwrightRun = (command: string) => SANDWRIGHT_RUN.test(command);
