import { NOTE_CAP, type ActionResult, type StartedRun } from '#/actions';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { findBlockedReply } from '#/notes';

export interface ReplyNote {
  readonly runId: string;
  readonly note: string;
  readonly from: string;
}

interface BlockedRuns {
  // The issue of the run's record on this machine, or null: another machine's run is left to it.
  readonly issueOf: (runId: string) => Promise<number | null>;
  readonly resume: (reply: ReplyNote) => Promise<ActionResult<StartedRun>>;
}

const LIST_LIMIT = '300';
const TRIMMED = '… (trimmed)';

const capped = (text: string) =>
  text.length <= NOTE_CAP ? text : `${text.slice(0, NOTE_CAP - TRIMMED.length)}${TRIMMED}`;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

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
  const continueIssue = async (issue: number): Promise<readonly number[]> => {
    const found = await findBlockedReply({ gh, issue });
    if (found === null || (await runs.issueOf(found.runId)) !== issue) {
      return [];
    }
    await gh(['issue', 'edit', String(issue), '--remove-label', labels.waiting]);
    const result = await runs.resume({
      runId: found.runId,
      note: capped(found.reply.body),
      from: found.reply.author,
    });
    if (result.ok) {
      log(`#${issue}: @${found.reply.author} replied. ${result.message}`);
      return [issue];
    }
    warn(`Couldn't continue #${issue} after @${found.reply.author}'s reply: ${result.reason}`);
    return [];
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
          warn(`Couldn't check #${issue} for a reply: ${message(error)}`);
          return [];
        }),
      ),
    );
    return continued.flat();
  } catch (error) {
    warn(`Couldn't check blocked issues for replies: ${message(error)}`);
    return [];
  }
};
