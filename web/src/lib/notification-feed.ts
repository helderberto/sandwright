import { eventFor, runNotification } from './notify';
import type { RunRecord } from './types';

const WEEK_MS = 7 * 24 * 3_600_000;
const KEPT = 50;

export interface FeedItem {
  readonly runId: string;
  readonly title: string;
  readonly body: string;
  readonly at: string;
  readonly attention: boolean;
}

const itemFor = (run: RunRecord): FeedItem | null => {
  const event = eventFor(run);
  if (event === null || run.finishedAt === null) {
    return null;
  }
  const { title, body, attention } = runNotification(event);
  return { runId: run.id, title, body, at: run.finishedAt, attention };
};

// The notification list: built from the runs, so it reads the same on every device and after a reload.
export const notificationFeed = ({
  runs,
  now,
}: {
  readonly runs: readonly RunRecord[];
  readonly now: number;
}): readonly FeedItem[] =>
  runs
    .map(itemFor)
    .filter((item) => item !== null)
    .filter((item) => now - Date.parse(item.at) <= WEEK_MS)
    .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, KEPT);

export const unreadCount = ({
  feed,
  seenAt,
}: {
  readonly feed: readonly FeedItem[];
  readonly seenAt: string | null;
}): number =>
  seenAt === null
    ? feed.length
    : feed.filter((item) => Date.parse(item.at) > Date.parse(seenAt)).length;
