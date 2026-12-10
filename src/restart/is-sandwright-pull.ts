import { isSandwrightBranch, prefixOf, type RunRecord } from '#/shared';

// Authors can't tell them apart, since sandwright pushes as the owner: the branch and a run do.
// Each record names the prefix its run was made under, so a changed branchPrefix keeps old runs.
export const isSandwrightPull = ({
  branch,
  records,
}: {
  branch: string;
  records: readonly RunRecord[];
}) =>
  records.some(
    (record) =>
      record.branch === branch && isSandwrightBranch({ branch, prefix: prefixOf(record) }),
  );
