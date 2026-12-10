import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { runRecord } from '#/test-support';
import { publishDone } from './publish-done.ts';

const branch = 'sandwright/42-sort-20261205-0930';
const done = runRecord({
  id: 'sandwright-42-sort-20261205-0930',
  branch,
  brief: '',
  issue: { number: 42, title: 'Sort' },
  status: 'done',
  commits: 2,
});
const url = 'https://github.com/me/app/pull/9';
const list = ['pr', 'list', '--head', branch, '--state', 'all', '--json', 'number,url,state'];

const tools = (pulls: readonly object[]) => ({
  gh: vi.fn(async (args: readonly string[]) => {
    if (args[1] === 'list') {
      return JSON.stringify(pulls);
    }
    return args[1] === 'create' ? `${url}\n` : '';
  }),
  git: vi.fn(async (args: readonly string[]) => (args[0] === 'log' ? 'fix: sort\n' : '')),
});

describe('publishDone', () => {
  it('opens the pull request a crash kept it from opening, and records it', async () => {
    const fakes = tools([]);
    const save = vi.fn(async () => {});

    const message = await publishDone(
      { record: done, merge: false },
      { ...fakes, secrets: [], labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS, save },
    );

    expect(fakes.gh).toHaveBeenCalledWith(list);
    expect(fakes.gh.mock.calls.map(([args]) => args.slice(0, 2).join(' '))).toContain('pr create');
    expect(save).toHaveBeenCalledWith({ ...done, prUrl: url });
    expect(message).toBe(`published: ${url}`);
  });

  it("lists the run's review rounds in the pull request it opens", async () => {
    const fakes = tools([]);
    const reviewed = {
      ...done,
      reviews: [
        { round: 1, at: '2026-12-05T09:55:00.000Z', verdict: 'approve' as const, findings: [] },
      ],
    };

    await publishDone(
      { record: reviewed, merge: false },
      {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        save: vi.fn(),
      },
    );

    const create = fakes.gh.mock.calls.find(([args]) => args[1] === 'create');
    expect(create?.[0].at(-1)).toContain('Round 1: approve');
  });

  it('holds a run with a proposal, pushing nothing', async () => {
    const fakes = tools([]);
    const save = vi.fn(async () => {});

    await expect(
      publishDone(
        { record: { ...done, proposal: 'Edit CI' }, merge: false },
        { ...fakes, secrets: [], labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS, save },
      ),
    ).rejects.toThrow('it proposes a change to a guarded path');
    expect(fakes.git.mock.calls.some(([args]) => args[0] === 'push')).toBe(false);
  });

  it('pushes to the pull request it already has, opening no second one', async () => {
    const fakes = tools([{ number: 9, url, state: 'OPEN' }]);

    await publishDone(
      { record: done, merge: false },
      {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        save: vi.fn(),
      },
    );

    expect(fakes.git).toHaveBeenCalledWith(['push', 'origin', branch]);
    expect(fakes.gh.mock.calls.map(([args]) => args[1])).not.toContain('create');
  });

  it('only records a pull request that was merged or closed meanwhile', async () => {
    const fakes = tools([{ number: 9, url, state: 'MERGED' }]);
    const save = vi.fn(async () => {});

    const message = await publishDone(
      { record: done, merge: true },
      { ...fakes, secrets: [], labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS, save },
    );

    expect(fakes.git).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith({ ...done, prUrl: url });
    expect(message).toBe(`already has ${url}`);
  });

  it('records why publishing failed, and fails', async () => {
    const fakes = {
      ...tools([]),
      git: vi.fn(async () => {
        throw new Error('push denied');
      }),
    };
    const save = vi.fn(async () => {});

    await expect(
      publishDone(
        { record: done, merge: false },
        { ...fakes, secrets: [], labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS, save },
      ),
    ).rejects.toThrow('push denied');
    expect(save).toHaveBeenCalledWith({ ...done, error: 'Not published: push denied' });
  });

  it('merges a brief run into the checked-out branch when asked', async () => {
    const brief = runRecord({ status: 'done', commits: 1 });
    const fakes = {
      gh: vi.fn(),
      git: vi.fn(async (args: readonly string[]) => (args[0] === 'symbolic-ref' ? 'main\n' : '')),
    };

    const message = await publishDone(
      { record: brief, merge: true },
      {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        save: vi.fn(),
      },
    );

    expect(fakes.gh).not.toHaveBeenCalled();
    expect(message).toBe('merged into main');
  });

  it("opens the follow-up issue for the run's criteria only a person can check", async () => {
    const fakes = tools([]);
    const checking = { ...done, needsYou: ['Run it on a Mac'] };

    await publishDone(
      { record: checking, merge: false },
      {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        save: vi.fn(),
      },
    );

    const create = fakes.gh.mock.calls.find(
      ([args]) => args[0] === 'issue' && args[1] === 'create',
    );
    expect(create?.[0]).toContain('hitl');
  });
});

describe('publishDone, after a merge', () => {
  it('tells the hook which pull request merged', async () => {
    const fakes = tools([{ number: 9, url, state: 'OPEN' }]);
    const merged = vi.fn(async () => {});

    await publishDone(
      { record: done, merge: true },
      {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        save: vi.fn(),
        merged,
      },
    );

    expect(merged).toHaveBeenCalledWith({
      job: expect.objectContaining({ repo: done.repo, branch }),
      pr: url,
    });
  });
});
