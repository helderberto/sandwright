import { NOTE_CAP, type ActionResult, type StartedRun } from '#/actions';
import type { Exec } from '#/exec';
import { ensureLabel, type LabelNames } from '#/labels';
import { findBlockedReply, findPlanApproval } from '#/notes';
import { errorMessage } from '#/shared';

export interface ReplyNote {
  readonly runId: string;
  readonly note: string;
  readonly from: string;
}

interface BlockedRuns {
  // The issue of the run's record on this machine, or null: another machine's run is left to it.
  readonly issueOf: (runId: string) => Promise<number | null>;
  // Whether a run on this machine is blocked on the issue and not resolved.
  readonly hasBlockedRun: (issue: number) => Promise<boolean>;
  readonly resume: (reply: ReplyNote) => Promise<ActionResult<StartedRun>>;
}

const LIST_LIMIT = '300';
const TRIMMED = '… (trimmed)';

const PLAN_IN_REVISION = 1000;

const approvedNote = (plan: string) =>
  `A writer approved your plan. Build it as written.\n\n${plan}`;

const revisionNote = ({ plan, reply }: { plan: string | undefined; reply: string }) =>
  plan === undefined
    ? reply
    : `Your plan:\n${plan.slice(0, PLAN_IN_REVISION)}\n\nThe changes asked:\n${reply}`;

const capped = (text: string) =>
  text.length <= NOTE_CAP ? text : `${text.slice(0, NOTE_CAP - TRIMMED.length)}${TRIMMED}`;

// Each issue labelled blocked whose question a writer answered: its run continues with the reply.
// The label goes first, so a later check can't continue the same run twice.
// The issues continued come back: a run started for one would race the continued one.
export const continueBlocked = async ({
  gh,
  labels,
  runs,
  log,
  warn,
}: {
  gh: Exec;
  labels: LabelNames;
  runs: BlockedRuns;
  log: (message: string) => void;
  warn: (message: string) => void;
}): Promise<readonly number[]> => {
  const resume = async ({
    issue,
    runId,
    note,
    from,
    what,
  }: {
    issue: number;
    runId: string;
    note: string;
    from: string;
    what: string;
  }): Promise<readonly number[]> => {
    await gh(['issue', 'edit', String(issue), '--remove-label', labels.waiting]);
    const result = await runs.resume({ runId, note: capped(note), from });
    if (result.ok) {
      log(`#${issue}: @${from} ${what}. ${result.message}`);
      return [issue];
    }
    warn(`Couldn't continue #${issue} after @${from}'s ${what}: ${result.reason}`);
    return [];
  };

  const approveIssue = async (issue: number): Promise<readonly number[] | null> => {
    const approval = await findPlanApproval({ gh, issue, label: labels.planOk });
    if (approval === null || (await runs.issueOf(approval.runId)) !== issue) {
      return null;
    }
    if (!approval.byLabel) {
      const label = await ensureLabel({ gh, names: labels, role: 'planOk' });
      await gh(['issue', 'edit', String(issue), '--add-label', label]);
    }
    return resume({
      issue,
      runId: approval.runId,
      note: approvedNote(approval.plan),
      from: approval.approver,
      what: 'approved the plan',
    });
  };

  const continueIssue = async (issue: number): Promise<readonly number[]> => {
    if (!(await runs.hasBlockedRun(issue))) {
      await gh(['issue', 'edit', String(issue), '--remove-label', labels.waiting]);
      return [];
    }
    const approved = await approveIssue(issue);
    if (approved !== null) {
      return approved;
    }
    const found = await findBlockedReply({ gh, issue });
    if (found === null || (await runs.issueOf(found.runId)) !== issue) {
      return [];
    }
    return resume({
      issue,
      runId: found.runId,
      note: revisionNote({ plan: found.plan, reply: found.reply.body }),
      from: found.reply.author,
      what: 'replied',
    });
  };

  try {
    // A full list, filtered here: gh's --label goes through a search index that can lag.
    const listed = await gh([
      'issue',
      'list',
      '--state',
      'open',
      '--limit',
      LIST_LIMIT,
      '--json',
      'number,labels',
      '--jq',
      `.[] | select(any(.labels[]; .name == "${labels.waiting}")) | .number`,
    ]);
    const issues = listed
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map(Number);
    const continued = await Promise.all(
      issues.map((issue) =>
        continueIssue(issue).catch((error: unknown) => {
          warn(`Couldn't check #${issue} for a reply: ${errorMessage(error)}`);
          return [];
        }),
      ),
    );
    return continued.flat();
  } catch (error) {
    warn(`Couldn't check blocked issues for replies: ${errorMessage(error)}`);
    return [];
  }
};
