import { NOTE_CAP, type ActionResult, type StartedRun } from '#/actions';
import type { Exec } from '#/exec';
import { BLOCKED_LABEL, findBlockedReply } from '#/notes';

export interface ReplyNote {
  readonly runId: string;
  readonly note: string;
  readonly from: string;
}

interface BlockedRuns {
  // The run's record is on this machine: another machine's run is left to it.
  readonly known: (runId: string) => Promise<boolean>;
  readonly resume: (reply: ReplyNote) => Promise<ActionResult<StartedRun>>;
}

const TRIMMED = '… (trimmed)';

const capped = (text: string) =>
  text.length <= NOTE_CAP ? text : `${text.slice(0, NOTE_CAP - TRIMMED.length)}${TRIMMED}`;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Each issue labelled blocked whose question a writer answered: its run continues with the reply.
// The label goes first, so a later check can't continue the same run twice.
export const continueBlocked = async ({
  gh,
  runs,
  log,
  warn,
}: {
  gh: Exec;
  runs: BlockedRuns;
  log: (message: string) => void;
  warn: (message: string) => void;
}) => {
  const continueIssue = async (issue: number) => {
    const found = await findBlockedReply({ gh, issue });
    if (found === null || !(await runs.known(found.runId))) {
      return;
    }
    await gh(['issue', 'edit', String(issue), '--remove-label', BLOCKED_LABEL]);
    const result = await runs.resume({
      runId: found.runId,
      note: capped(found.reply.body),
      from: found.reply.author,
    });
    if (result.ok) {
      log(`#${issue}: @${found.reply.author} replied. ${result.message}`);
      return;
    }
    warn(`Couldn't continue #${issue} after @${found.reply.author}'s reply: ${result.reason}`);
  };

  try {
    const listed = await gh([
      'issue',
      'list',
      '--label',
      BLOCKED_LABEL,
      '--state',
      'open',
      '--json',
      'number',
      '--jq',
      '.[].number',
    ]);
    const issues = listed
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map(Number);
    for (const issue of issues) {
      await continueIssue(issue).catch((error: unknown) => {
        warn(`Couldn't check #${issue} for a reply: ${message(error)}`);
      });
    }
  } catch (error) {
    warn(`Couldn't check blocked issues for replies: ${message(error)}`);
  }
};
