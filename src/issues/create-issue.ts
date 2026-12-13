import type { Exec } from '#/exec';

export const createIssue = async ({
  gh,
  title,
  label,
  body,
}: {
  gh: Exec;
  title: string;
  label: string;
  body: string;
}): Promise<number> => {
  const output = await gh(['issue', 'create', '--title', title, '--label', label, '--body', body]);
  const number = /\/issues\/(\d+)/.exec(output)?.[1];
  if (number === undefined) {
    throw new Error(`gh issue create gave no issue number: ${output.trim()}`);
  }
  return Number(number);
};
