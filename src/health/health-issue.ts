import type { Exec } from '#/exec';
import { ensureLabel, type LabelNames } from '#/labels';
import type { HealthReport } from './types.ts';

// The project's one open health issue gets the report as a comment; with none open, the report
// opens one, labelled as the health label. Returns the issue's number.
export const raiseHealthIssue = async ({
  gh,
  report,
  labels,
}: {
  gh: Exec;
  report: HealthReport;
  labels: LabelNames;
}): Promise<number> => {
  const label = await ensureLabel({ gh, names: labels, role: 'health' });
  const open: readonly { number: number }[] = JSON.parse(
    await gh([
      'issue',
      'list',
      '--label',
      label,
      '--state',
      'open',
      '--json',
      'number',
      '--limit',
      '1',
    ]),
  );
  const [existing] = open;
  if (existing !== undefined) {
    await gh(['issue', 'comment', String(existing.number), '--body', report.body]);
    return existing.number;
  }
  const output = await gh([
    'issue',
    'create',
    '--title',
    report.title,
    '--label',
    label,
    '--body',
    report.body,
  ]);
  const number = /\/issues\/(\d+)/.exec(output)?.[1];
  if (number === undefined) {
    throw new Error(`gh issue create gave no issue number: ${output.trim()}`);
  }
  return Number(number);
};

export const closeHealthIssue = async ({
  gh,
  number,
  reason,
}: {
  gh: Exec;
  number: number;
  reason: string;
}) => {
  await gh(['issue', 'close', String(number), '--comment', reason]);
};

export const isIssueClosed = async ({ gh, number }: { gh: Exec; number: number }) => {
  const { state }: { state: string } = JSON.parse(
    await gh(['issue', 'view', String(number), '--json', 'state']),
  );
  return state === 'CLOSED';
};
