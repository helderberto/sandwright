import { loadMachineConfig } from '#/config';
import { readFlaky } from '#/flaky';
import { isProjectPaused } from '#/projects';
import { notify } from '#/notify';
import {
  buildReport,
  deliverReport,
  formatReport,
  readLastSent,
  saveReport,
  sendDueReport,
  writeLastSent,
  type Report,
} from '#/report';
import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';
import { reportToPhones } from './report-to-phones.ts';
import { REPORT_FILE, REPORTS_FILE } from './report-files.ts';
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

// Sends the report once a day from `at`. The dashboard keeps it whatever else fails, so a
// machine with no desktop never loses it. A notification, a GitHub issue per project and a
// push to paired phones follow.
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
        keep: async (kept) =>
          saveReport({
            file: REPORTS_FILE,
            entry: { at: new Date().toISOString(), report: kept },
          }),
        channels: [
          async (sent) => {
            notify({ title: 'sandwright', body: formatReport(sent) });
          },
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
