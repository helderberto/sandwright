import type { Exec } from '#/exec';

export const fetchChoreBranches = async ({
  gh,
  label,
}: {
  gh: Exec;
  label: string;
}): Promise<readonly string[]> => {
  const pulls: readonly { headRefName: string }[] = JSON.parse(
    await gh([
      'pr',
      'list',
      '--state',
      'open',
      '--label',
      label,
      '--json',
      'headRefName',
      '--limit',
      '100',
    ]),
  );
  return pulls.map(({ headRefName }) => headRefName);
};
