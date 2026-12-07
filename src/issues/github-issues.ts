import {
  AREA_PREFIX,
  BLOCKED_LABEL,
  ISSUE_FIELDS,
  LIST_LIMIT,
  PRIORITY,
  PRIORITY_LABELS,
  PRIORITY_RANK,
  READY_LABEL,
  REFACTOR_LABEL,
  SPEC_FIELDS,
} from './constants.ts';
import type { Exec } from '#/exec';
import type { Issue, OpenBlockers, Priority, QueuedIssue, ReadyQueue, Spec } from './types.ts';

interface RawIssue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly url: string;
  readonly labels: readonly { readonly name: string }[];
  readonly blockedBy: {
    readonly nodes: readonly { readonly number: number; readonly state: string }[];
  } | null;
  readonly parent: { readonly number: number } | null;
}

interface RawSpec extends Omit<Spec, 'comments'> {
  readonly comments: readonly { readonly body: string }[];
}

const toIssue = (raw: RawIssue): Issue => ({
  number: raw.number,
  title: raw.title,
  body: raw.body,
  url: raw.url,
  parent: raw.parent?.number ?? null,
  areas: raw.labels.flatMap(({ name }) =>
    name.startsWith(AREA_PREFIX) ? [name.slice(AREA_PREFIX.length)] : [],
  ),
  ...(raw.labels.some(({ name }) => name === REFACTOR_LABEL) ? { refactor: true } : {}),
});

const hasLabel = ({ raw, label }: { raw: RawIssue; label: string }) =>
  raw.labels.some(({ name }) => name === label);

const priorityOf = (raw: RawIssue): Priority => {
  if (hasLabel({ raw, label: PRIORITY_LABELS.high })) {
    return PRIORITY.high;
  }
  return hasLabel({ raw, label: PRIORITY_LABELS.low }) ? PRIORITY.low : PRIORITY.normal;
};

const openBlockers = (raw: RawIssue) =>
  (raw.blockedBy?.nodes ?? [])
    .filter(({ state }) => state !== 'CLOSED')
    .map(({ number }) => number);

const toQueued = (raw: RawIssue): QueuedIssue => ({
  ...toIssue(raw),
  priority: priorityOf(raw),
  blockers: openBlockers(raw),
});

// High first, then normal, then low. The lower number breaks a tie.
const inRunOrder = (a: QueuedIssue, b: QueuedIssue) =>
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.number - b.number;

const listQueued = async (gh: Exec): Promise<readonly QueuedIssue[]> => {
  // A full list, filtered here: gh's --label goes through a search index that can lag.
  const raws: readonly RawIssue[] = JSON.parse(
    await gh(['issue', 'list', '--state', 'open', '--limit', LIST_LIMIT, '--json', ISSUE_FIELDS]),
  );
  return raws
    .filter(
      (raw) => hasLabel({ raw, label: READY_LABEL }) && !hasLabel({ raw, label: BLOCKED_LABEL }),
    )
    .map(toQueued)
    .toSorted(inRunOrder);
};

export const fetchQueue = async ({ gh }: { gh: Exec }): Promise<ReadyQueue> => {
  const queued = await listQueued(gh);
  return {
    ready: queued.filter(({ blockers }) => blockers.length === 0),
    blocked: queued.filter(({ blockers }) => blockers.length > 0),
  };
};

const withoutQueue = ({
  number,
  title,
  body,
  url,
  parent,
  areas,
  refactor,
}: QueuedIssue): Issue => ({
  number,
  title,
  body,
  url,
  parent,
  areas,
  ...(refactor === true ? { refactor } : {}),
});

const viewIssue = async ({ gh, number }: { gh: Exec; number: number }): Promise<RawIssue> =>
  JSON.parse(await gh(['issue', 'view', String(number), '--json', ISSUE_FIELDS]));

export const fetchIssues = async ({
  gh,
  numbers,
}: {
  gh: Exec;
  numbers: readonly number[];
}): Promise<readonly Issue[]> => {
  if (numbers.length > 0) {
    const raws = await Promise.all(numbers.map((number) => viewIssue({ gh, number })));
    return raws.map(toQueued).toSorted(inRunOrder).map(withoutQueue);
  }
  return (await fetchQueue({ gh })).ready.map(withoutQueue);
};

export const fetchOpenBlockers = async ({
  gh,
  numbers,
}: {
  gh: Exec;
  numbers: readonly number[];
}): Promise<readonly OpenBlockers[]> => {
  const raws = await Promise.all(numbers.map((number) => viewIssue({ gh, number })));
  return raws.map((raw) => ({ number: raw.number, blockers: openBlockers(raw) }));
};

export const fetchSpec = async ({ gh, number }: { gh: Exec; number: number }): Promise<Spec> => {
  const raw: RawSpec = JSON.parse(
    await gh(['issue', 'view', String(number), '--json', SPEC_FIELDS]),
  );
  return {
    number: raw.number,
    title: raw.title,
    body: raw.body,
    comments: raw.comments.map(({ body }) => body),
  };
};
