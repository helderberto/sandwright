import { errorMessage } from '#/shared';

export interface HostHooks {
  readonly beforeRun: readonly string[];
  readonly afterRun: readonly string[];
}

const inOrder = (commands: readonly string[], run: (command: string) => Promise<void>) =>
  commands.reduce((done, command) => done.then(() => run(command)), Promise.resolve());

// Runs the project's host commands around the work. Teardown runs however the work or setup ends.
// A failed teardown only warns: it mustn't hide the run's own outcome.
export const withHostHooks = async <T>(
  {
    hooks,
    run,
    warn,
  }: { hooks: HostHooks; run: (command: string) => Promise<void>; warn: (message: string) => void },
  work: () => Promise<T>,
): Promise<T> => {
  try {
    await inOrder(hooks.beforeRun, run);
    return await work();
  } finally {
    await inOrder(hooks.afterRun, run).catch((error: unknown) => {
      warn(`afterRun failed: ${errorMessage(error)}`);
    });
  }
};
