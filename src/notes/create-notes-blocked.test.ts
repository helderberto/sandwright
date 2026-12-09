import { DEFAULT_LABEL_NAMES, type LabelNames } from '#/labels';
import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { blockedMarker } from './constants.ts';
import { createNotes } from './create-notes.ts';

const REASON = 'npm test fails the same way on main.';

const blocked = runRecord({
  status: 'blocked',
  issue: { number: 7, title: 'Fix login' },
  issueUrl: 'https://github.com/o/r/issues/7',
  error: REASON,
});

const fakeGitHub = (found = '') =>
  vi.fn<Exec>(async (args) => {
    if (args.includes('--paginate')) {
      return found;
    }
    return args.includes('.id') ? '42\n' : '';
  });

const finish = async ({
  gh,
  record = blocked,
  labels = DEFAULT_LABEL_NAMES,
}: {
  gh: Exec;
  record?: typeof blocked;
  labels?: LabelNames;
}) => {
  const notes = createNotes({
    mode: 'issue-and-pr',
    tools: { gh, git: vi.fn<Exec>(async () => '') },
    secrets: [],
    labels,
    warn: vi.fn(),
  });
  await notes.finish({ record, merged: false });
};

const bodies = (gh: ReturnType<typeof fakeGitHub>) =>
  gh.mock.calls
    .map(([args]) => args.find((arg) => arg.startsWith('body=')) ?? '')
    .filter((body) => body.includes(blockedMarker(blocked.id)));

describe('createNotes: a blocked run', () => {
  it('posts one comment with the reason and how to answer, and adds the label', async () => {
    const gh = fakeGitHub();

    await finish({ gh });

    const posted = bodies(gh);
    expect(posted).toHaveLength(1);
    expect(posted[0]).toContain(REASON);
    expect(posted[0]).toContain(blockedMarker(blocked.id));
    expect(posted[0]).toContain('Reply on this issue');
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'edit',
      '7',
      '--add-label',
      DEFAULT_LABEL_NAMES.waiting,
    ]);
  });

  it('creates the label before adding it, so a repo without it still gets it', async () => {
    const gh = fakeGitHub();

    await finish({ gh });

    const calls = gh.mock.calls.map(([args]) => args);
    const create = calls.findIndex((args) => args[0] === 'label' && args[1] === 'create');
    const add = calls.findIndex((args) => args.includes('--add-label'));
    expect(create).toBeGreaterThanOrEqual(0);
    expect(calls[create]).toEqual(expect.arrayContaining([DEFAULT_LABEL_NAMES.waiting, '--force']));
    expect(create).toBeLessThan(add);
  });

  it('posts no second comment when an earlier process already did', async () => {
    const gh = fakeGitHub('99\n');

    await finish({ gh });

    expect(bodies(gh)).toHaveLength(0);
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'edit',
      '7',
      '--add-label',
      DEFAULT_LABEL_NAMES.waiting,
    ]);
  });

  it('asks nothing for a run that is not blocked', async () => {
    const gh = fakeGitHub();

    await finish({ gh, record: { ...blocked, status: 'incomplete', error: null } });

    expect(gh).not.toHaveBeenCalledWith([
      'issue',
      'edit',
      '7',
      '--add-label',
      DEFAULT_LABEL_NAMES.waiting,
    ]);
  });
});

describe('createNotes: a blocked run with a mapped waiting label', () => {
  it('creates and adds the mapped label', async () => {
    const gh = fakeGitHub();

    await finish({ gh, labels: { ...DEFAULT_LABEL_NAMES, waiting: 'paused' } });

    expect(gh).toHaveBeenCalledWith(['issue', 'edit', '7', '--add-label', 'paused']);
    expect(gh.mock.calls.map(([args]) => args)).toContainEqual(
      expect.arrayContaining(['label', 'create', 'paused']),
    );
  });
});
