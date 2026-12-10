import type { Exec } from '#/exec';
import { failFollowUp, fetchFollowUps } from '#/follow-ups';
import type { LabelNames } from '#/labels';
import type { RunRecord } from '#/shared';

interface Projects {
  readonly repos: () => Promise<readonly string[]>;
  readonly gh: (repo: string) => Exec;
  readonly labels: (repo: string) => Promise<LabelNames>;
}

// The open follow-ups of every project with runs. A project whose gh fails is left out.
export const followUpsOf = async ({ repos, gh, labels }: Projects) => {
  const perRepo = await Promise.all(
    (await repos()).map((repo) =>
      labels(repo)
        .then((names) => fetchFollowUps({ gh: gh(repo), labels: names }))
        .then(
          (found) =>
            found.map(({ number, title, url, runId, criteria }) => ({
              repo,
              number,
              title,
              url,
              runId,
              criteria,
            })),
          () => [],
        ),
    ),
  );
  return perRepo.flat();
};

// "It failed" in the dashboard: the fix issue for the run's follow-up, in the run's repo.
export const openFixFor =
  ({ gh, labels }: Projects) =>
  async (record: Pick<RunRecord, 'id' | 'repo'>, note: string) =>
    failFollowUp({
      gh: gh(record.repo),
      run: { runId: record.id, note, labels: await labels(record.repo) },
    });
