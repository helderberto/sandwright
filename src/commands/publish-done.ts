import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { publishedRecord, type SaveRecord } from '#/run-state';
import type { PullRef, RunRecord, Settings } from '#/shared';
import { publishReports } from './publish-reports.ts';

interface FoundPull {
  readonly number: number;
  readonly url: string;
  readonly state: string;
}

// Any pull request from the branch, so a resume never opens a second one.
const existingPull = async ({ gh, branch }: { gh: Exec; branch: string }) => {
  const pulls = JSON.parse(
    await gh(['pr', 'list', '--head', branch, '--state', 'all', '--json', 'number,url,state']),
  ) as readonly FoundPull[];
  return pulls[0] ?? null;
};

const text = (value: string | Error | undefined) =>
  value instanceof Error ? `not merged: ${value.message}` : value;

// Lands a run that finished before a crash kept its batch from landing it.
export const publishDone = async (
  { record, merge }: { record: RunRecord; merge: boolean },
  {
    gh,
    git,
    secrets,
    labels,
    settings,
    save,
    holdPaths,
    merged,
  }: {
    gh: Exec;
    git: Exec;
    secrets: readonly string[];
    labels: LabelNames;
    settings: Settings;
    save: SaveRecord;
    holdPaths?: readonly string[];
    merged?: (input: { job: { repo: string; branch: string }; pr: string }) => Promise<void>;
  },
) => {
  const found = record.issue === null ? null : await existingPull({ gh, branch: record.branch });
  if (found !== null && found.state !== 'OPEN') {
    await save(publishedRecord({ record, pr: found.url }));
    return `already has ${found.url}`;
  }
  const pull: PullRef | null =
    found === null ? null : { number: found.number, url: found.url, branch: record.branch };
  const [report] = await publishReports({
    reports: [
      {
        job: {
          repo: record.repo,
          brief: record.brief,
          branch: record.branch,
          issue: record.issue,
          pull,
        },
        outcome: {
          commits: record.commits ?? 0,
          completed: true,
          reviews: record.reviews,
          ...(record.proposal === null ? {} : { proposal: record.proposal }),
          ...(record.needsYou.length === 0 ? {} : { needsYou: record.needsYou }),
        },
      },
    ],
    tools: { gh, git },
    secrets,
    labels,
    settings,
    merge,
    ...(holdPaths === undefined ? {} : { holdPaths }),
    ...(merged === undefined ? {} : { merged }),
  });
  await save(publishedRecord({ record, pr: report?.pr }));
  if (report?.pr instanceof Error) {
    throw report.pr;
  }
  const parts = [
    report?.pr === undefined ? null : `published: ${report.pr}`,
    text(report?.merge) ?? null,
  ].filter((part) => part !== null);
  return parts.length === 0 ? 'nothing to land' : parts.join(', ');
};
