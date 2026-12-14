import type { Exec } from '#/exec';
import type { RunRecord } from '#/shared';
import { EXCERPT_LIMIT } from './constants.ts';
import { reworkEvent } from './rework-event.ts';
import type { LessonEvent } from './types.ts';

interface PullCommits {
  readonly commits: readonly { readonly oid: string; readonly committedDate: string }[];
}

const attempt = async <T>(read: () => Promise<T | null>): Promise<T | null> => {
  try {
    return await read();
  } catch {
    return null;
  }
};

const event = ({
  kind,
  record,
  pr,
  excerpt,
}: {
  kind: LessonEvent['kind'];
  record: RunRecord;
  pr: string;
  excerpt: string;
}): LessonEvent => ({
  kind,
  runId: record.id,
  pr,
  excerpt: excerpt.slice(0, EXCERPT_LIMIT),
});

const revertEvent = async ({ record, pr, gh }: { record: RunRecord; pr: string; gh: Exec }) => {
  const reverts = JSON.parse(
    await gh(['pr', 'list', '--head', `revert/${record.id}`, '--state', 'all', '--json', 'url']),
  ) as readonly unknown[];
  return reverts.length === 0
    ? null
    : event({ kind: 'revert', record, pr, excerpt: await gh(['pr', 'diff', pr]) });
};

// The agent and the owner commit under one identity, so a commit after the run ended is the owner's.
const ownerEditEvent = async ({ record, pr, gh }: { record: RunRecord; pr: string; gh: Exec }) => {
  const { commits } = JSON.parse(await gh(['pr', 'view', pr, '--json', 'commits'])) as PullCommits;
  const finished = Date.parse(record.finishedAt ?? '');
  const late = commits.find(({ committedDate }) => Date.parse(committedDate) > finished);
  const repo = /github\.com\/([^/]+\/[^/]+)\/pull\//.exec(pr)?.[1];
  if (late === undefined || repo === undefined) {
    return null;
  }
  const patch = await gh([
    'api',
    `repos/${repo}/commits/${late.oid}`,
    '--jq',
    '[.files[].patch // empty] | join("\\n")',
  ]);
  return event({ kind: 'owner-edit', record, pr, excerpt: patch });
};

// Every lesson-worthy thing that happened to a run. An event gh can't read is skipped.
export const findEvents = async ({
  record,
  gh,
}: {
  record: RunRecord;
  gh: Exec;
}): Promise<readonly LessonEvent[]> => {
  const pr = record.prUrl;
  if (pr === null) {
    return [];
  }
  const found = [
    reworkEvent(record),
    await attempt(() => revertEvent({ record, pr, gh })),
    await attempt(() => ownerEditEvent({ record, pr, gh })),
  ];
  return found.filter((each): each is LessonEvent => each !== null);
};
