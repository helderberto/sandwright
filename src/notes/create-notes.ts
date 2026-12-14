import { ensureLabel } from '#/labels';
import { errorMessage, RUN_STATUS, type RunRecord } from '#/shared';
import { cantGoOn } from './cant-go-on.ts';
import { blockedComment } from './blocked-comment.ts';
import { blockedMarker, evidenceMarker, NOTES_MODE, runMarker } from './constants.ts';
import { settleEarlierRuns } from './end-run-comment.ts';
import { evidenceComment } from './evidence-comment.ts';
import { editComment, findComment, postComment, updatePullNotes } from './github-notes.ts';
import { pullNotes } from './pull-notes.ts';
import { runningComment } from './running-comment.ts';
import type { NotesSetup } from './types.ts';

type Save = (record: RunRecord) => Promise<void>;

const COMMIT_LIMIT = '20';

// Posts a run's notes on GitHub from the host: one running comment on the issue, edited in place,
// the Notes section of its pull request, and an evidence comment when it can't go on.
// Comment ids and the last text sent live here, so an unchanged note costs no call.
export const createNotes = (setup: NotesSetup) => {
  const { mode, tools, secrets, labels } = setup;
  const onIssue = mode === NOTES_MODE.issueAndPr;
  const commentIds = new Map<string, string>();
  const sent = new Map<string, string>();
  const settled = new Set<number>();

  const quietly = (work: () => Promise<void>) =>
    work().catch((error: unknown) => {
      setup.warn(`notes: ${errorMessage(error)}`);
    });

  const once = async ({
    key,
    text,
    send,
  }: {
    key: string;
    text: string;
    send: () => Promise<void>;
  }) => {
    if (sent.get(key) === text) {
      return;
    }
    await send();
    sent.set(key, text);
  };

  const settleDead = async ({ issue, current }: { issue: number; current: string }) => {
    if (settled.has(issue) || setup.records === undefined) {
      return;
    }
    settled.add(issue);
    await settleEarlierRuns({
      gh: tools.gh,
      issue,
      current,
      records: await setup.records(),
    });
  };

  const syncRunning = async ({ record, merged }: { record: RunRecord; merged: boolean }) => {
    const issue = record.issue?.number;
    const unstarted: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.notStarted];
    if (!onIssue || issue === undefined || unstarted.includes(record.status)) {
      return;
    }
    await quietly(() => settleDead({ issue, current: record.id }));
    const body = runningComment({ record, merged });
    await once({
      key: `run:${record.id}`,
      text: body,
      send: async () => {
        const known =
          commentIds.get(record.id) ??
          (await findComment({ gh: tools.gh, at: { issue, marker: runMarker(record.id) } }));
        const id = known ?? (await postComment({ gh: tools.gh, at: { issue, body } }));
        commentIds.set(record.id, id);
        if (known !== null) {
          await editComment({ gh: tools.gh, at: { id, body } });
        }
      },
    });
  };

  const syncPull = async ({ record, url }: { record: RunRecord; url: string | null }) => {
    const section = pullNotes({ handoff: record.handoff, reviews: record.reviews, secrets });
    if (mode === NOTES_MODE.off || url === null || section === '') {
      return;
    }
    await once({
      key: `pull:${url}`,
      text: section,
      send: () => updatePullNotes({ gh: tools.gh, at: { url, section } }),
    });
  };

  const commits = async (record: RunRecord) =>
    (
      await tools
        .git([
          'log',
          '--format=%h %s',
          `--max-count=${COMMIT_LIMIT}`,
          `${record.base?.sha ?? 'HEAD'}..${record.branch}`,
        ])
        .catch(() => '')
    )
      .split('\n')
      .filter((line) => line !== '');

  const postEvidence = async (record: RunRecord) => {
    const issue = record.issue?.number;
    if (!onIssue || issue === undefined || !cantGoOn(record)) {
      return;
    }
    const marker = evidenceMarker(record.id);
    if ((await findComment({ gh: tools.gh, at: { issue, marker } })) !== null) {
      return;
    }
    const body = evidenceComment({ record, work: { commits: await commits(record), secrets } });
    await postComment({ gh: tools.gh, at: { issue, body } });
  };

  // A question for a person, not a note: only off keeps it from the issue.
  const askBlocked = async (record: RunRecord) => {
    const issue = record.issue?.number;
    if (mode === NOTES_MODE.off || issue === undefined || record.status !== RUN_STATUS.blocked) {
      return;
    }
    const marker = blockedMarker(record.id);
    if ((await findComment({ gh: tools.gh, at: { issue, marker } })) === null) {
      await postComment({
        gh: tools.gh,
        at: { issue, body: blockedComment({ record, secrets, labels }) },
      });
    }
    const label = await ensureLabel({ gh: tools.gh, names: labels, role: 'waiting' });
    await tools.gh(['issue', 'edit', String(issue), '--add-label', label]);
  };

  return {
    // Wraps a run's save: each saved record moves its notes along.
    track:
      ({ save, pullOf }: { save: Save; pullOf: (runId: string) => string | null }): Save =>
      async (record) => {
        await save(record);
        await quietly(() => syncRunning({ record, merged: false }));
        await quietly(() => syncPull({ record, url: pullOf(record.id) }));
      },
    // Once the run has landed, or failed to.
    finish: async ({ record, merged }: { record: RunRecord; merged: boolean }) => {
      await quietly(() => syncRunning({ record, merged }));
      await quietly(() => syncPull({ record, url: record.prUrl }));
      await quietly(() => postEvidence(record));
      await quietly(() => askBlocked(record));
    },
  };
};

export type Notes = ReturnType<typeof createNotes>;
