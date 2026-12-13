import type { Exec } from '#/exec';
import { RUN_STATUS, type RunRecord } from '#/shared';
import { runMarker } from './constants.ts';
import { editComment, readOwnComment } from './github-notes.ts';
import { runningComment } from './running-comment.ts';

// Edits the run's own comment on its issue to say how it ended. No comment is no error.
export const endRunComment = async ({
  gh,
  record,
  discarded = false,
}: {
  gh: Exec;
  record: RunRecord;
  discarded?: boolean;
}) => {
  const issue = record.issue?.number;
  if (issue === undefined) {
    return;
  }
  const comment = await readOwnComment({ gh, at: { issue, marker: runMarker(record.id) } });
  const body = runningComment({ record, merged: false, discarded });
  if (comment !== null && comment.body !== body) {
    await editComment({ gh, at: { id: comment.id, body } });
  }
};

// A run that died never edits its comment again: a new run of the issue closes it out.
export const settleEarlierRuns = async ({
  gh,
  issue,
  current,
  records,
}: {
  gh: Exec;
  issue: number;
  current: string;
  records: readonly RunRecord[];
}) => {
  const dead = records.filter(
    (record) =>
      record.id !== current &&
      record.issue?.number === issue &&
      record.status === RUN_STATUS.interrupted,
  );
  await Promise.all(dead.map((record) => endRunComment({ gh, record })));
};
