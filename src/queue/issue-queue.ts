import type { NextChore } from '#/chores';
import { PRIORITY, type QueuedIssue, type ReadyQueue } from '#/issues';
import type { IssueQueue, QueueEntry } from './types.ts';

type Fields = Readonly<Record<string, unknown>>;

const PRIORITIES: readonly unknown[] = Object.values(PRIORITY);

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

const isEntry = (value: unknown): value is QueueEntry =>
  isObject(value) &&
  isNumber(value.number) &&
  isString(value.title) &&
  isString(value.url) &&
  PRIORITIES.includes(value.priority) &&
  Array.isArray(value.blockers) &&
  value.blockers.every(isNumber);

const isEntries = (value: unknown): value is readonly QueueEntry[] =>
  Array.isArray(value) && value.every(isEntry);

const isChore = (value: unknown): value is NextChore =>
  isObject(value) && isString(value.brief) && isString(value.at);

const toEntry = ({ number, title, url, priority, blockers }: QueuedIssue): QueueEntry => ({
  number,
  title,
  url,
  priority,
  blockers,
});

// What the queue file holds: no issue bodies, only what Up next shows.
export const toIssueQueue = ({
  repo,
  checkedAt,
  queue,
  chore,
}: {
  repo: string;
  checkedAt: string;
  queue: ReadyQueue;
  chore?: NextChore | undefined;
}): IssueQueue => ({
  repo,
  checkedAt,
  ready: queue.ready.map(toEntry),
  blocked: queue.blocked.map(toEntry),
  ...(chore === undefined ? {} : { chore }),
});

export const parseIssueQueue = (value: unknown): IssueQueue | null => {
  if (
    !isObject(value) ||
    !isString(value.repo) ||
    !isString(value.checkedAt) ||
    !isEntries(value.ready) ||
    !isEntries(value.blocked)
  ) {
    return null;
  }
  const { repo, checkedAt, ready, blocked } = value;
  return {
    repo,
    checkedAt,
    ready,
    blocked,
    ...(isChore(value.chore) ? { chore: value.chore } : {}),
  };
};
