import { isMadeBySandwright, type RunRecord } from '#/shared';

// --branch takes a branch sandwright made: under the configured prefix, or one an earlier run used.
export const checkRunBranch = async ({
  branch,
  current,
  records,
}: {
  branch: string | null;
  current: string;
  records: () => Promise<readonly Pick<RunRecord, 'branchPrefix'>[]>;
}) => {
  if (branch === null) {
    return;
  }
  if (!isMadeBySandwright({ branch, current, records: await records() })) {
    throw new Error(
      `Invalid branch "${branch}": --branch takes a branch sandwright made, under ${current}`,
    );
  }
};
