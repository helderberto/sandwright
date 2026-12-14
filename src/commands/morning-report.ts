import { loadMachineConfig } from '#/config';
import { readFlaky } from '#/flaky';
import { isProjectPaused } from '#/projects';
import {
  buildReport,
  deliverReport,
  readLastSent,
  sendDueReport,
  writeLastSent,
  type Report,
} from '#/report';
import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';
import { reportToPhones } from './report-to-phones.ts';
import { REPORT_FILE } from './report-files.ts';
import { reportToGithub } from './report-to-github.ts';

// One report for the given repos: all of them for the dashboard, one for a project's issue.
const buildFor = async ({
  repos,
  now,
}: {
  repos: readonly string[];
  now: Date;
}): Promise<Report> => {
  const flaky = await Promise.all(
    repos.map(
      async (repo) => [repo, await readFlaky({ dir: MACHINE_PATHS.controlDir, repo })] as const,
    ),
  );
  const paused = await Promise.all(
    repos.map((repo) => isProjectPaused({ dir: MACHINE_PATHS.controlDir, repo })),
  );
  const runs = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  return buildReport({
    runs: runs.filter(({ repo }) => repos.includes(repo)),
    flaky: Object.fromEntries(flaky),
    pausedRepos: repos.filter((_, i) => paused[i] === true),
    now: now.getTime(),
  });
};

// Sends the report once a day from `at`: a push to paired phones, and a comment on a GitHub
// issue per project when report.github is set.
export const sendMorningReport = ({ at, repos }: { at: string; repos: readonly string[] }) =>
  sendDueReport({
    at,
    now: new Date(),
    readLastSent: () => readLastSent(REPORT_FILE),
    writeLastSent: (sentAt) => writeLastSent({ file: REPORT_FILE, at: sentAt }),
    build: () => buildFor({ repos, now: new Date() }),
    deliver: async (report) => {
      const { report: settings } = await loadMachineConfig(MACHINE_PATHS.configFile);
      await deliverReport({
        report,
        channels: [
          reportToPhones,
          async () =>
            settings?.github === true
              ? reportToGithub({
                  repos,
                  reportFor: async (repo) => buildFor({ repos: [repo], now: new Date() }),
                })
              : undefined,
        ],
      });
    },
  });
