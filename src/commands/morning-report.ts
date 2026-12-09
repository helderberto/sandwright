import { join } from 'node:path';
import { readFlaky } from '#/flaky';
import { isProjectPaused } from '#/projects';
import { buildReport, formatReport, readLastSent, sendDueReport, writeLastSent } from '#/report';
import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';

// When the report last went out, so a restart doesn't send it twice.
const REPORT_FILE = join(MACHINE_PATHS.home, '.local', 'state', 'sandwright', 'report.json');

const buildNow = async ({ repos, now }: { repos: readonly string[]; now: Date }) => {
  const flaky = await Promise.all(
    repos.map(
      async (repo) => [repo, await readFlaky({ dir: MACHINE_PATHS.controlDir, repo })] as const,
    ),
  );
  const paused = await Promise.all(
    repos.map((repo) => isProjectPaused({ dir: MACHINE_PATHS.controlDir, repo })),
  );
  return formatReport(
    buildReport({
      runs: await readRunRecords({ dir: MACHINE_PATHS.runsDir }),
      flaky: Object.fromEntries(flaky),
      pausedRepos: repos.filter((_, i) => paused[i] === true),
      now: now.getTime(),
    }),
  );
};

// Sends the report once a day from `at`, as a notification on this machine.
export const sendMorningReport = ({ at, repos }: { at: string; repos: readonly string[] }) =>
  sendDueReport({
    at,
    now: new Date(),
    readLastSent: () => readLastSent(REPORT_FILE),
    writeLastSent: (sentAt) => writeLastSent({ file: REPORT_FILE, at: sentAt }),
    build: () => buildNow({ repos, now: new Date() }),
    deliver: (report) => notify(report.replaceAll(/["\\]/g, "'")),
  });
