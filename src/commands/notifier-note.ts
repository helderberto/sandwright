import { createExec } from '#/exec';
import { buildNotifier, NOTIFIER_NAME } from '#/notify';
import { MACHINE_PATHS } from './constants.ts';

export const buildLocalNotifier = () =>
  buildNotifier({
    home: MACHINE_PATHS.home,
    run: async ({ bin, args }) => {
      await createExec({ bin, cwd: '/' })(args);
    },
  });

// Builds the notifier app on macOS. A failed build only leaves osascript sending.
export const notifierNote = async ({
  platform,
  build,
}: {
  platform: NodeJS.Platform;
  build: () => Promise<string>;
}) => {
  if (platform !== 'darwin') {
    return null;
  }
  return build().then(
    (app) => `Built the ${NOTIFIER_NAME}: ${app}`,
    (error: unknown) =>
      `The ${NOTIFIER_NAME} was not built: ${error instanceof Error ? error.message : String(error)}. Notifications go through osascript.`,
  );
};
