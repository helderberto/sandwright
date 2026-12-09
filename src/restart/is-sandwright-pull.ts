import { BRANCH_PREFIX, type RunRecord } from '#/shared';

// Authors can't tell them apart, since sandwright pushes as the owner: the branch and a run do.
export const isSandwrightPull = ({
  branch,
  records,
}: {
  branch: string;
  records: readonly RunRecord[];
}) => branch.startsWith(BRANCH_PREFIX) && records.some((record) => record.branch === branch);
