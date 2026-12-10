import type { Exec } from '#/exec';
import { fetchFailedCheckNames, fetchOpenPulls, type OpenPull } from '#/issues';
import { compareWithBase, fetchDefault } from '#/merge';
import { prefixesOf, type RunRecord } from '#/shared';
import type { StalePull } from './types.ts';

const reasonOf = ({
  conflicts,
  failed,
}: {
  conflicts: readonly string[];
  failed: readonly string[];
}) =>
  [
    ...(conflicts.length > 0 ? [`conflicts in ${conflicts.join(', ')}`] : []),
    ...(failed.length > 0 ? [`failing check ${failed.join(', ')}`] : []),
  ].join('; ');

// Checked against a remote-tracking ref, so the host's own branches stay untouched.
const check = async ({
  tools: { gh, git },
  base,
  pull,
}: {
  tools: { gh: Exec; git: Exec };
  base: { name: string; ref: string };
  pull: OpenPull;
}): Promise<StalePull> => {
  const ref = `refs/remotes/origin/${pull.branch}`;
  await git(['fetch', 'origin', `+refs/heads/${pull.branch}:${ref}`]);
  const [{ conflicts }, failed] = await Promise.all([
    compareWithBase({ git, base, branch: ref }),
    fetchFailedCheckNames({ gh, number: pull.number }),
  ]);
  return {
    pull: pull.number,
    base: base.name,
    reason: reasonOf({ conflicts, failed }),
    issues: pull.issues,
  };
};

// sandwright's open pull requests that conflict with the default branch, or fail their checks.
export const findStalePulls = async ({
  gh,
  git,
  current,
  records,
}: {
  gh: Exec;
  git: Exec;
  // branchPrefix now, and the run records that name the prefixes earlier runs used.
  current: string;
  records: () => Promise<readonly Pick<RunRecord, 'branchPrefix'>[]>;
}): Promise<readonly StalePull[]> => {
  const pulls = await fetchOpenPulls({
    gh,
    adoptAny: false,
    prefixes: prefixesOf({ current, records: await records() }),
  });
  if (pulls.length === 0) {
    return [];
  }
  const base = await fetchDefault(git);
  // One at a time: concurrent fetches in one repo fight over its ref locks.
  const checked = await pulls.reduce<Promise<readonly StalePull[]>>(
    async (previous, pull) => [
      ...(await previous),
      await check({ tools: { gh, git }, base, pull }),
    ],
    Promise.resolve([]),
  );
  return checked.filter(({ reason }) => reason !== '');
};
