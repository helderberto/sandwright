import { matchGlob, POLICY_FILE, WAITING_FOR_HUMAN } from '#/shared';
import { ALWAYS_REVIEW_DIRS } from './constants.ts';
import type { PolicyState } from './types.ts';

const alwaysReview = (file: string) =>
  file === POLICY_FILE || ALWAYS_REVIEW_DIRS.some((dir) => file.startsWith(dir));

const globOf = ({
  file,
  paths,
  tier,
}: {
  file: string;
  paths: Readonly<Record<string, string>>;
  tier: string;
}) =>
  Object.entries(paths).find(
    ([glob, value]) => value === tier && matchGlob({ path: file, glob, dot: true }),
  )?.[0];

// Why a diff waits for a person, or null when it may land on its own. Review beats auto, so a
// broad auto glob never loosens a narrower review one. An unreadable policy reviews everything.
export const reviewReason = ({
  state,
  files,
}: {
  state: PolicyState;
  files: readonly string[];
}): string | null => {
  if (state.kind === 'missing') {
    return null;
  }
  if (state.kind === 'invalid') {
    return files.length === 0
      ? null
      : `${WAITING_FOR_HUMAN}${POLICY_FILE} is invalid (${state.error}), so every path needs review`;
  }
  const { paths, default: fallback } = state.policy;
  for (const file of files) {
    if (alwaysReview(file)) {
      return `${WAITING_FOR_HUMAN}${file} always needs review`;
    }
    const review = globOf({ file, paths, tier: 'review' });
    if (review !== undefined) {
      return `${WAITING_FOR_HUMAN}${file} matches the review path ${review} in ${POLICY_FILE}`;
    }
    if (globOf({ file, paths, tier: 'auto' }) === undefined && fallback === 'review') {
      return `${WAITING_FOR_HUMAN}${file} matches no path in ${POLICY_FILE}, and the default tier is review`;
    }
  }
  return null;
};
