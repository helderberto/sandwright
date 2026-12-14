import type { Exec } from '#/exec';
import { RUN_ID_PATTERN } from '#/run-state';
import { BLOCKED_MARKER_PATTERN, PLAN_PATTERN } from './constants.ts';
import { canWrite, lastAsked, readComments } from './issue-comments.ts';
import type { PlanApproval } from './types.ts';

const APPROVING = ['+1', 'hooray', 'heart', 'rocket'];

const lines = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

const firstWriter = async ({
  gh,
  logins,
}: {
  gh: Exec;
  logins: readonly string[];
}): Promise<string | null> => {
  const [login, ...rest] = logins;
  if (login === undefined) {
    return null;
  }
  return (await canWrite({ gh, login })) ? login : firstWriter({ gh, logins: rest });
};

const reactedBy = async ({ gh, comment }: { gh: Exec; comment: number }) =>
  lines(
    await gh([
      'api',
      `repos/{owner}/{repo}/issues/comments/${comment}/reactions`,
      '--paginate',
      '--jq',
      `.[] | select(.content as $c | ${JSON.stringify(APPROVING)} | index($c)) | .user.login`,
    ]),
  );

// Who last put the label on, unless it has been taken off since. The last event is picked here,
// over every page, because jq runs once per page.
const labeledBy = async ({ gh, issue, label }: { gh: Exec; issue: number; label: string }) => {
  const last = lines(
    await gh([
      'api',
      `repos/{owner}/{repo}/issues/${issue}/events`,
      '--paginate',
      '--jq',
      `.[] | select((.event == "labeled" or .event == "unlabeled") and .label.name == ${JSON.stringify(label)}) | "\\(.event) \\(.actor.login)"`,
    ]),
  ).at(-1);
  return last?.startsWith('labeled ') === true ? [last.slice('labeled '.length)] : [];
};

// A writer's approval of the latest plan comment: a reaction on it, or the approval label.
// Only someone with write access counts, as for a reply with changes. Null when the latest blocked comment is no plan, or none approved it.
export const findPlanApproval = async ({
  gh,
  issue,
  label,
}: {
  gh: Exec;
  issue: number;
  label: string;
}): Promise<PlanApproval | null> => {
  const comments = await readComments({ gh, issue });
  const comment = comments[await lastAsked({ gh, comments })];
  const runId = BLOCKED_MARKER_PATTERN.exec(comment?.body ?? '')?.[1];
  const plan = PLAN_PATTERN.exec(comment?.body ?? '')?.[1];
  if (
    comment === undefined ||
    comment.id === undefined ||
    plan === undefined ||
    runId === undefined ||
    !RUN_ID_PATTERN.test(runId)
  ) {
    return null;
  }
  const reactor = await firstWriter({
    gh,
    logins: [...new Set(await reactedBy({ gh, comment: comment.id }))],
  });
  if (reactor !== null) {
    return { runId, plan, approver: reactor, byLabel: false };
  }
  const labeler = await firstWriter({ gh, logins: await labeledBy({ gh, issue, label }) });
  return labeler === null ? null : { runId, plan, approver: labeler, byLabel: true };
};
