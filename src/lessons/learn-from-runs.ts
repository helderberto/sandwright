import { errorMessage, type RunRecord } from '#/shared';
import type { Proposed } from './propose-lesson.ts';
import type { LessonEvent } from './types.ts';

const RECENT_MS = 14 * 24 * 60 * 60 * 1000;

interface Tools {
  readonly events: (record: RunRecord) => Promise<readonly LessonEvent[]>;
  readonly propose: (event: LessonEvent) => Promise<Proposed>;
  // The ledger: an event handled once is never drafted again, whatever the pass decided.
  readonly seen: (key: string) => Promise<boolean>;
  readonly mark: (key: string) => Promise<void>;
  readonly log: (line: string) => void;
  readonly warn: (line: string) => void;
}

const recent = ({ record, now }: { record: RunRecord; now: Date }) =>
  record.finishedAt !== null && now.getTime() - Date.parse(record.finishedAt) < RECENT_MS;

const learnOne = async ({ event, tools }: { event: LessonEvent; tools: Tools }) => {
  const key = `${event.runId}-${event.kind}`;
  if (await tools.seen(key)) {
    return;
  }
  const result = await tools.propose(event);
  await tools.mark(key);
  tools.log(
    result.kind === 'opened'
      ? `lesson from ${key}: ${result.url}`
      : `lesson from ${key}: dropped, ${result.reason}`,
  );
};

// Learns from the repo's recent finished runs. Off by default. Failures warn, never throw.
export const learnFromRuns = async ({
  records,
  repo,
  enabled,
  now,
  tools,
}: {
  records: readonly RunRecord[];
  repo: string;
  enabled: boolean;
  now: Date;
  tools: Tools;
}) => {
  if (!enabled) {
    return;
  }
  const mine = records.filter(
    (record) =>
      record.repo === repo &&
      record.status === 'done' &&
      record.prUrl !== null &&
      recent({ record, now }),
  );
  for (const record of mine) {
    try {
      for (const event of await tools.events(record)) {
        await learnOne({ event, tools }).catch((error: unknown) => {
          tools.warn(`Couldn't learn from ${record.id}: ${errorMessage(error)}`);
        });
      }
    } catch (error) {
      tools.warn(`Couldn't learn from ${record.id}: ${errorMessage(error)}`);
    }
  }
};
