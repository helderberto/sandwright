import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { handledMarker } from './constants.ts';
import { fetchFollowUps } from './fetch-follow-ups.ts';
import { openFixIssue } from './open-fix-issue.ts';
import type { FollowUp, FollowUpComment } from './types.ts';

type Reverted =
  { readonly ok: true; readonly message: string } | { readonly ok: false; readonly reason: string };

const COMMAND = /^(fail|revert):\s*([\s\S]*)$/i;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const comment = ({ gh, followUp, text }: { gh: Exec; followUp: FollowUp; text: string }) =>
  gh(['issue', 'comment', String(followUp.number), '--body', text]);

// The owner's comments that start with fail: or revert: and weren't handled yet.
const pending = ({ followUp, owner }: { followUp: FollowUp; owner: string }) =>
  followUp.comments.flatMap((each: FollowUpComment) => {
    const [, word, note] = COMMAND.exec(each.body.trim()) ?? [];
    const handled = followUp.comments.some(({ body }) => body.includes(handledMarker(each.id)));
    const theirs = each.author.toLowerCase() === owner.toLowerCase();
    return word === undefined || note === undefined || handled || !theirs
      ? []
      : [{ id: each.id, command: word.toLowerCase(), note: note.trim() }];
  });

// The marker goes first, so a later check never acts on the same comment twice.
const act = async ({
  gh,
  labels,
  revert,
  followUp,
  command,
}: {
  gh: Exec;
  labels: LabelNames;
  revert: (runId: string) => Promise<Reverted>;
  followUp: FollowUp;
  command: { id: string; command: string; note: string };
}) => {
  await comment({
    gh,
    followUp,
    text: `${handledMarker(command.id)}\nsandwright is acting on this comment.`,
  });
  if (command.command === 'fail') {
    const url = await openFixIssue({ gh, run: { followUp, note: command.note, labels } });
    return comment({ gh, followUp, text: `Opened ${url} for an agent to fix this.` });
  }
  if (followUp.runId === null) {
    return comment({
      gh,
      followUp,
      text: "Couldn't tell which run to revert: run `sandwright revert <run-id>` yourself.",
    });
  }
  const result = await revert(followUp.runId);
  return comment({
    gh,
    followUp,
    text: result.ok ? result.message : `Not reverted: ${result.reason}`,
  });
};

const handleOne = async ({
  gh,
  labels,
  revert,
  owner,
  followUp,
}: {
  gh: Exec;
  labels: LabelNames;
  revert: (runId: string) => Promise<Reverted>;
  owner: string;
  followUp: FollowUp;
}) => {
  const commands = pending({ followUp, owner });
  for (const command of commands) {
    await act({ gh, labels, revert, followUp, command });
  }
  const ticked = followUp.criteria.length > 0 && followUp.criteria.every(({ done }) => done);
  if (commands.length === 0 && ticked) {
    await gh([
      'issue',
      'close',
      String(followUp.number),
      '--comment',
      'Every box is ticked: closing.',
    ]);
  }
};

// Closes the loop on follow-ups: only the authenticated user's comments act. Failures warn, never throw.
export const handleFollowUps = async ({
  gh,
  labels,
  revert,
  log,
  warn,
}: {
  gh: Exec;
  labels: LabelNames;
  revert: (runId: string) => Promise<Reverted>;
  log: (message: string) => void;
  warn: (message: string) => void;
}) => {
  try {
    const owner = (await gh(['api', 'user', '--jq', '.login'])).trim();
    const followUps = await fetchFollowUps({ gh, labels });
    for (const followUp of followUps) {
      await handleOne({ gh, labels, revert, owner, followUp }).then(
        () => undefined,
        (error: unknown) => {
          warn(`Couldn't handle follow-up #${followUp.number}: ${message(error)}`);
        },
      );
    }
    log(`checked ${followUps.length} follow-ups`);
  } catch (error) {
    warn(`Couldn't check follow-ups: ${message(error)}`);
  }
};
