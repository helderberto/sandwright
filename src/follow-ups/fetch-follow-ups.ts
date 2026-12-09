import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { ISSUE_FIELDS, LIST_LIMIT } from './constants.ts';
import { parseFollowUp } from './parse-follow-up.ts';
import type { FollowUp, RawIssue } from './types.ts';

// The open follow-ups: issues under the human label that sandwright wrote with a checklist.
export const fetchFollowUps = async ({
  gh,
  labels,
}: {
  gh: Exec;
  labels: LabelNames;
}): Promise<readonly FollowUp[]> => {
  const listed = JSON.parse(
    await gh([
      'issue',
      'list',
      '--state',
      'open',
      '--label',
      labels.human,
      '--limit',
      LIST_LIMIT,
      '--json',
      ISSUE_FIELDS,
    ]),
  ) as readonly RawIssue[];
  return listed.flatMap((issue) => parseFollowUp(issue) ?? []);
};

export const fetchFollowUp = async ({ gh, issue }: { gh: Exec; issue: string }) =>
  parseFollowUp(JSON.parse(await gh(['issue', 'view', issue, '--json', ISSUE_FIELDS])) as RawIssue);
