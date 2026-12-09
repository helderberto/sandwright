import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { FLAKY_HOW, type FlakyTest } from '#/shared';
import { it } from '#/test-support';
import { readFlaky } from './flaky-file.ts';
import { recordFlaky } from './record-flaky.ts';

const REPO = '/home/me/app';
const FILE = 'src/a.test.ts';
const flaky: readonly FlakyTest[] = [{ file: FILE, how: FLAKY_HOW.passedAlone }];

const setup = (dir: string) => {
  const gh = vi.fn<Exec>(async (args) =>
    args[0] === 'issue' && args[1] === 'create' ? 'https://github.com/me/app/issues/55\n' : '',
  );
  const record = (n: number) =>
    recordFlaky({
      dir,
      repo: REPO,
      gh,
      labels: DEFAULT_LABEL_NAMES,
      run: { id: `run-${n}`, branch: `sandwright/${n}`, flaky },
    });
  const calls = (verb: string) =>
    gh.mock.calls.filter(([args]) => args[0] === 'issue' && args[1] === verb);
  return { gh, record, calls };
};

describe('recordFlaky', () => {
  it('counts each run that saw a flaky test, without opening an issue before the third', async ({
    tempDir,
  }) => {
    const { record, calls } = setup(tempDir);

    await record(1);
    await record(2);

    const list = await readFlaky({ dir: tempDir, repo: REPO });
    expect(list[FILE]?.sightings.map(({ runId }) => runId)).toEqual(['run-1', 'run-2']);
    expect(calls('create')).toHaveLength(0);
  });

  it('opens one issue, labelled flaky, on the third sighting', async ({ tempDir }) => {
    const { record, gh, calls } = setup(tempDir);

    await record(1);
    await record(2);
    await record(3);

    const [create] = calls('create');
    expect(create?.[0]).toEqual(expect.arrayContaining(['--label', 'flaky']));
    expect(gh).toHaveBeenCalledWith(expect.arrayContaining(['label', 'create', 'flaky']));
    expect(create?.[0].join(' ')).toContain(FILE);
    expect((await readFlaky({ dir: tempDir, repo: REPO }))[FILE]?.issue).toBe(55);
  });

  it('comments on that issue for later sightings, never opening a second', async ({ tempDir }) => {
    const { record, calls } = setup(tempDir);

    await record(1);
    await record(2);
    await record(3);
    await record(4);

    expect(calls('create')).toHaveLength(1);
    const [comment] = calls('comment');
    expect(comment?.[0].slice(0, 3)).toEqual(['issue', 'comment', '55']);
    expect(calls('comment')).toHaveLength(1);
  });

  it('counts a run once, even when recorded twice', async ({ tempDir }) => {
    const { record } = setup(tempDir);

    await record(1);
    await record(1);

    expect((await readFlaky({ dir: tempDir, repo: REPO }))[FILE]?.sightings).toHaveLength(1);
  });

  it('keeps the count when gh fails, and opens the issue on the next sighting', async ({
    tempDir,
  }) => {
    const { record, gh, calls } = setup(tempDir);
    await record(1);
    await record(2);
    gh.mockRejectedValueOnce(new Error('offline'));

    await expect(record(3)).rejects.toThrow('offline');
    await record(4);

    expect(calls('create').length).toBeGreaterThanOrEqual(1);
    expect((await readFlaky({ dir: tempDir, repo: REPO }))[FILE]?.issue).toBe(55);
  });
});
