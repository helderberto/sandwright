import type { Exec } from '#/exec';

const BATCH = 50;

const ISSUE_URL = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/issues\/(\d+)$/;

const QUERY_HEAD =
  'query($owner: String!, $name: String!) { repository(owner: $owner, name: $name) {';

interface Ref {
  readonly owner: string;
  readonly name: string;
  readonly number: number;
}

const refOf = (url: string): readonly Ref[] => {
  const [, owner, name, number] = ISSUE_URL.exec(url) ?? [];
  return owner === undefined || name === undefined || number === undefined
    ? []
    : [{ owner, name, number: Number(number) }];
};

const batchesOf = (refs: readonly Ref[]): readonly (readonly Ref[])[] =>
  Array.from({ length: Math.ceil(refs.length / BATCH) }, (_, index) =>
    refs.slice(index * BATCH, (index + 1) * BATCH),
  );

const closedIn = async ({ gh, refs }: { gh: Exec; refs: readonly Ref[] }) => {
  const [first] = refs;
  if (first === undefined) {
    return [];
  }
  const fields = refs.map(({ number }) => `i${number}: issue(number: ${number}) { url state }`);
  try {
    const raw = JSON.parse(
      await gh([
        'api',
        'graphql',
        '-f',
        `query=${QUERY_HEAD} ${fields.join(' ')} } }`,
        '-f',
        `owner=${first.owner}`,
        '-f',
        `name=${first.name}`,
      ]),
    ) as {
      readonly data: {
        readonly repository: Readonly<Record<string, { url: string; state: string } | null>>;
      };
    };
    return Object.values(raw.data.repository).flatMap((issue) =>
      issue?.state === 'CLOSED' ? [issue.url] : [],
    );
  } catch {
    return [];
  }
};

// Which of the issues the runs refer to are closed, so the dashboard knows which runs' issues are
// spent. Only those issues are asked for, fifty to a call: a repo's latest closed issues would miss
// an old one. A call that fails drops only its own issues.
export const fetchClosedIssues = async ({
  gh,
  urls,
}: {
  gh: Exec;
  urls: readonly string[];
}): Promise<readonly string[]> => {
  const refs = [...new Set(urls)].flatMap(refOf);
  const repos = [...new Set(refs.map(({ owner, name }) => `${owner}/${name}`))];
  const batches = repos.flatMap((repo) =>
    batchesOf(refs.filter(({ owner, name }) => `${owner}/${name}` === repo)),
  );
  const closed = await Promise.all(batches.map((batch) => closedIn({ gh, refs: batch })));
  return closed.flat();
};
