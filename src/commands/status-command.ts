import {
  isQuitKey,
  parseStatusArgs,
  POLL_MS,
  readStatus,
  SCREEN,
  screenFrame,
  watchStatus,
} from '#/status';
import { MACHINE_PATHS } from './constants.ts';

const FOOTER = ['', 'Press q or Ctrl-C to quit.'];

const printOnce = async () => {
  const width = process.stdout.isTTY ? process.stdout.columns : Infinity;
  const lines = await readStatus({
    dir: MACHINE_PATHS.runsDir,
    now: new Date(),
    width,
    color: false,
  });
  console.log(lines.join('\n'));
  return 0;
};

const quitOnKeys = (controller: AbortController) => {
  const onKey = (key: string) => {
    if (isQuitKey(key)) {
      controller.abort();
    }
  };
  const quit = () => controller.abort();
  process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', onKey).resume();
  process.once('SIGINT', quit).once('SIGTERM', quit);
  return () => {
    process.stdin.off('data', onKey).pause();
    process.stdin.setRawMode(false);
    process.off('SIGINT', quit).off('SIGTERM', quit);
  };
};

const watchLive = async () => {
  const controller = new AbortController();
  const release = quitOnKeys(controller);
  process.stdout.write(SCREEN.enter);
  try {
    await watchStatus({
      read: async () => [
        ...(await readStatus({
          dir: MACHINE_PATHS.runsDir,
          now: new Date(),
          width: process.stdout.columns,
          color: !process.env.NO_COLOR,
        })),
        ...FOOTER,
      ],
      draw: (lines) => process.stdout.write(screenFrame(lines)),
      pollMs: POLL_MS,
      signal: controller.signal,
    });
  } finally {
    process.stdout.write(SCREEN.leave);
    release();
  }
  return 0;
};

// A pipe or a terminal without a keyboard can't redraw or take q, so it gets one table.
export const statusCommand = async (argv: string[]) => {
  const { once } = parseStatusArgs(argv);
  return once || !process.stdout.isTTY || !process.stdin.isTTY ? printOnce() : watchLive();
};
