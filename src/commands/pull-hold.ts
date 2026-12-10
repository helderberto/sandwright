import type { Exec } from '#/exec';
import { fetchOpenPulls, type OpenPull } from '#/issues';
import { isSandwrightPull } from '#/restart';
import {
  heldArea,
  prefixesOf,
  WAIT_REASON,
  type Job,
  type PullWait,
  type RunRecord,
} from '#/shared';

// An open sandwright pull request holds the areas of the run that made it.
// A person's pull request holds none, and a run is never held by its own pull request.
export const pullHold = ({
  job,
  pulls,
  records,
}: {
  job: Job;
  pulls: readonly OpenPull[];
  records: readonly RunRecord[];
}): PullWait | null => {
  const own = job.issue?.number;
  const held = heldArea({
    areas: job.issue?.areas ?? [],
    holders: pulls
      .filter(
        (pull) =>
          (own === undefined || !pull.issues.includes(own)) &&
          isSandwrightPull({ branch: pull.branch, records }),
      )
      .map((pull) => ({
        number: pull.number,
        areas: records
          .filter(({ branch }) => branch === pull.branch)
          .flatMap((record) => record.issue?.areas ?? []),
      })),
  });
  return held === null ? null : { reason: WAIT_REASON.pull, area: held.area, pull: held.holder };
};

export type PullHold = (job: Job) => Promise<PullWait | null>;

// Reads the open pull requests each time, so a merged or closed one stops holding.
export const pullHoldFor =
  ({
    gh,
    current,
    records,
  }: {
    gh: Exec;
    current: string;
    records: () => Promise<readonly RunRecord[]>;
  }): PullHold =>
  async (job) => {
    if ((job.issue?.areas ?? []).length === 0) {
      return null;
    }
    const all = await records();
    const pulls = await fetchOpenPulls({
      gh,
      adoptAny: false,
      prefixes: prefixesOf({ current, records: all }),
    });
    return pullHold({ job, pulls, records: all });
  };
