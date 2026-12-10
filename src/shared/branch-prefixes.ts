import { DEFAULT_BRANCH_PREFIX } from './constants.ts';
import { isSandwrightBranch } from './is-sandwright-branch.ts';

interface Prefixed {
  readonly branchPrefix?: string;
}

// A record or job without a prefix is from before branchPrefix, so it used the default.
export const prefixOf = ({ branchPrefix }: Prefixed) => branchPrefix ?? DEFAULT_BRANCH_PREFIX;

// A changed branchPrefix leaves earlier runs under their own, which the run records still name.
export const prefixesOf = ({
  current,
  records,
}: {
  current: string;
  records: readonly Prefixed[];
}): readonly string[] => [...new Set([current, ...records.map(prefixOf)])];

export const isMadeBySandwright = ({
  branch,
  current,
  records,
}: {
  branch: string;
  current: string;
  records: readonly Prefixed[];
}) => prefixesOf({ current, records }).some((prefix) => isSandwrightBranch({ branch, prefix }));
