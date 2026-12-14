import { fakeExec, runRecord } from '#/test-support';
import { findEvents } from './find-events.ts';

const PR = 'https://github.com/me/app/pull/9';
const record = runRecord({
  id: 'run-a',
  prUrl: PR,
  finishedAt: '2026-12-05T10:00:00Z',
  reviews: [],
});
const commits = (...dates: string[]) =>
  JSON.stringify({ commits: dates.map((committedDate, i) => ({ oid: `sha${i}`, committedDate })) });

const answers = {
  'pr list --head revert/run-a --state all --json url': '[]',
  [`pr view ${PR} --json commits`]: commits('2026-12-05T09:59:00Z'),
};

describe('findEvents', () => {
  it('finds nothing on an untouched run', async () => {
    await expect(findEvents({ record, gh: fakeExec(answers) })).resolves.toEqual([]);
  });

  it('finds a revert, with the diff of the reverted pull request', async () => {
    const gh = fakeExec({
      ...answers,
      'pr list --head revert/run-a --state all --json url': '[{"url":"https://x/pull/10"}]',
      [`pr diff ${PR}`]: '+ bad line',
    });

    await expect(findEvents({ record, gh })).resolves.toEqual([
      { kind: 'revert', runId: 'run-a', pr: PR, excerpt: '+ bad line' },
    ]);
  });

  it('finds an owner commit pushed after the run finished, with its patch', async () => {
    const gh = fakeExec({
      ...answers,
      [`pr view ${PR} --json commits`]: commits('2026-12-05T09:59:00Z', '2026-12-05T11:00:00Z'),
      'api repos/me/app/commits/sha1 --jq [.files[].patch // empty] | join("\\n")':
        '+ fixed by hand',
    });

    await expect(findEvents({ record, gh })).resolves.toEqual([
      { kind: 'owner-edit', runId: 'run-a', pr: PR, excerpt: '+ fixed by hand' },
    ]);
  });

  it('cuts a long excerpt', async () => {
    const gh = fakeExec({
      ...answers,
      'pr list --head revert/run-a --state all --json url': '[{"url":"u"}]',
      [`pr diff ${PR}`]: 'x'.repeat(5000),
    });

    const [event] = await findEvents({ record, gh });

    expect(event?.excerpt).toHaveLength(3000);
  });

  it('skips an event gh cannot read', async () => {
    await expect(findEvents({ record, gh: fakeExec({}) })).resolves.toEqual([]);
  });

  it('finds nothing for a run without a pull request', async () => {
    await expect(
      findEvents({ record: { ...record, prUrl: null }, gh: fakeExec({}) }),
    ).resolves.toEqual([]);
  });
});
