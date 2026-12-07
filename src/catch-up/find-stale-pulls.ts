import type { Exec } from '#/exec';
import { fetchFailedCheckNames, fetchOpenPulls, type OpenPull } from '#/issues';
import { readBaseState } from '#/merge';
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
const check = async ({ gh, git, pull }: { gh: Exec; git: Exec; pull: OpenPull }) => {
  const ref = `refs/remotes/origin/${pull.branch}`;
  await git(['fetch', 'origin', `+refs/heads/${pull.branch}:${ref}`]);
  const [{ base, conflicts }, failed] = await Promise.all([
    readBaseState({ git, branch: ref }),
    fetchFailedCheckNames({ gh, number: pull.number }),
  ]);
  return { pull: pull.number, base, reason: reasonOf({ conflicts, failed }) };
};

// sandwright's open pull requests that conflict with the default branch, or fail their checks.
export const findStalePulls = async ({
  gh,
  git,
}: {
  gh: Exec;
  git: Exec;
}): Promise<readonly StalePull[]> => {
  const pulls = await fetchOpenPulls({ gh, adoptAny: false });
  const checked = await Promise.all(pulls.map((pull) => check({ gh, git, pull })));
  return checked.filter(({ reason }) => reason !== '');
};
