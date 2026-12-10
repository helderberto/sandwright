import { createExec } from '#/exec';
import { postReport } from '#/issues';
import { formatReport, type Report } from '#/report';
import { createRedact } from '#/shared';
import { machineSecrets } from './agent-secrets.ts';

// Each project's own report goes on its pinned issue. One failing project leaves the rest.
export const reportToGithub = async ({
  repos,
  reportFor,
}: {
  repos: readonly string[];
  reportFor: (repo: string) => Promise<Report>;
}) => {
  await Promise.allSettled(
    repos.map(async (repo) =>
      postReport({
        gh: createExec({ bin: 'gh', cwd: repo }),
        text: formatReport(await reportFor(repo)),
        redact: createRedact(machineSecrets([repo])),
      }),
    ),
  );
};
