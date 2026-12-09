import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { fetchFollowUps } from './fetch-follow-ups.ts';
import { openFixIssue } from './open-fix-issue.ts';

// The dashboard's "It failed": the same fix issue a fail: comment opens. The fix issue's url.
export const failFollowUp = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: { runId: string; note: string; labels: LabelNames };
}) => {
  const { runId, note, labels } = run;
  const followUp = (await fetchFollowUps({ gh, labels })).find((each) => each.runId === runId);
  if (followUp === undefined) {
    throw new Error(`${runId} has no open follow-up`);
  }
  const url = await openFixIssue({ gh, run: { followUp, note, labels } });
  await gh([
    'issue',
    'comment',
    String(followUp.number),
    '--body',
    `Reported as failed from the dashboard. Opened ${url} for an agent to fix this.`,
  ]);
  return url;
};
