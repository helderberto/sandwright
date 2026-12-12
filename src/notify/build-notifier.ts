import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOTIFIER_EXECUTABLE, NOTIFIER_NAME } from './constants.ts';
import { infoPlist } from './info-plist.ts';
import { notifierApp } from './notifier-app.ts';

const SOURCE = fileURLToPath(new URL('notifier/main.swift', import.meta.url));
const ICON = fileURLToPath(new URL('../../web/public/app-icon-512.png', import.meta.url));

type Run = (command: { bin: string; args: readonly string[] }) => Promise<void>;

const checkSwift = (run: Run) =>
  run({ bin: 'swiftc', args: ['--version'] }).catch(() => {
    throw new Error(
      `Building the ${NOTIFIER_NAME} needs swiftc, from the Xcode command line tools: xcode-select --install`,
    );
  });

// Builds the notifier app on this Mac from the repo's source, signed ad hoc. Never downloaded.
// It builds beside the app, so a failed build leaves the last one in place.
export const buildNotifier = async ({ home, run }: { home: string; run: Run }) => {
  await checkSwift(run);
  const app = notifierApp(home);
  const staged = `${app}.new`;
  const contents = join(staged, 'Contents');
  await rm(staged, { recursive: true, force: true });
  await mkdir(join(contents, 'MacOS'), { recursive: true });
  await mkdir(join(contents, 'Resources'), { recursive: true });
  await writeFile(join(contents, 'Info.plist'), infoPlist());
  await run({
    bin: 'swiftc',
    args: ['-O', '-o', join(contents, 'MacOS', NOTIFIER_EXECUTABLE), SOURCE],
  });
  await run({
    bin: 'sips',
    args: ['-s', 'format', 'icns', ICON, '--out', join(contents, 'Resources', 'AppIcon.icns')],
  });
  await run({ bin: 'codesign', args: ['--force', '--sign', '-', staged] });
  await rm(app, { recursive: true, force: true });
  await rename(staged, app);
  return app;
};
