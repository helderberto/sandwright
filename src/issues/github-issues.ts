import { AREA_PREFIX, ISSUE_FIELDS, LIST_LIMIT, READY_LABEL, SPEC_FIELDS } from './constants.ts';
import type { Exec } from '#/exec';
import type { Issue, OpenBlockers, Spec } from './types.ts';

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
});

const isReady = (raw: RawIssue) =>
  raw.labels.some(({ name }) => name === READY_LABEL) &&
  (raw.blockedBy?.nodes ?? []).every(({ state }) => state === 'CLOSED');

const byNumber = (a: Issue, b: Issue) => a.number - b.number;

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
    return raws.map(toIssue).toSorted(byNumber);
  }
  // A full list, filtered here: gh's --label goes through a search index that can lag.
  const raws: readonly RawIssue[] = JSON.parse(
    await gh(['issue', 'list', '--state', 'open', '--limit', LIST_LIMIT, '--json', ISSUE_FIELDS]),
  );
  return raws.filter(isReady).map(toIssue).toSorted(byNumber);
};

export const fetchOpenBlockers = async ({
  gh,
  numbers,
}: {
  gh: Exec;
  numbers: readonly number[];
}): Promise<readonly OpenBlockers[]> => {
  const raws = await Promise.all(numbers.map((number) => viewIssue({ gh, number })));
  return raws.map((raw) => ({
    number: raw.number,
    blockers: (raw.blockedBy?.nodes ?? [])
      .filter(({ state }) => state !== 'CLOSED')
      .map(({ number }) => number),
  }));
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
