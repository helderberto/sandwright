import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { createNotes } from './create-notes.ts';
import type { NotesMode } from './types.ts';

const pass = {
  reason: 'first',
  prompt: '',
  startedAt: '2026-12-05T09:30:02.000Z',
  endedAt: null,
  ended: null,
  contextSize: null,
} as const;

const running = runRecord({
  status: 'running',
  issue: { number: 7, title: 'Fix login' },
  issueUrl: 'https://github.com/o/r/issues/7',
  phase: 'working',
  passes: [{ ...pass, number: 1 }],
});

const PR = 'https://github.com/o/r/pull/9';

// A GitHub with no sandwright comments yet, that numbers each new one.
const fakeGitHub = (found = '') =>
  vi.fn<Exec>(async (args) => {
    if (args.includes('--paginate')) {
      return found;
    }
    if (args.includes('.id')) {
      return '42\n';
    }
    return args.includes('view') ? 'Closes #7' : '';
  });

const setup = ({ gh, mode = 'issue-and-pr' }: { gh: Exec; mode?: NotesMode }) => {
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const warn = vi.fn();
  const notes = createNotes({
    mode,
    tools: { gh, git: vi.fn<Exec>(async () => 'abc1234 feat: login\n') },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    warn,
  });
  return { save, warn, notes, saved: notes.track({ save, pullOf: () => null }) };
};

const posts = (gh: ReturnType<typeof fakeGitHub>) =>
  gh.mock.calls.filter(([args]) => args.includes('.id') && !args.includes('--paginate'));
const edits = (gh: ReturnType<typeof fakeGitHub>) =>
  gh.mock.calls.filter(([args]) => args.includes('PATCH'));

describe('createNotes: the running comment', () => {
  it('posts one comment when the run starts, then edits it as passes and phases move', async () => {
    const gh = fakeGitHub();
    const { saved, save } = setup({ gh });

    await saved(running);
    await saved({ ...running, phase: 'checking' });
    await saved({ ...running, passes: [...running.passes, { ...pass, number: 2 }] });

    expect(save).toHaveBeenCalledTimes(3);
    expect(posts(gh)).toHaveLength(1);
    expect(edits(gh)).toHaveLength(2);
    expect(edits(gh).at(-1)?.[0].at(-2)).toContain('Pass 2 of 10');
  });

  it('edits nothing when the comment would read the same', async () => {
    const gh = fakeGitHub();
    const { saved } = setup({ gh });

    await saved(running);
    await saved({ ...running, activity: 'Reading files' });

    expect(edits(gh)).toHaveLength(0);
  });

  it('edits the comment an earlier process posted, never a second one', async () => {
    const gh = fakeGitHub('17\n');
    const { saved } = setup({ gh });

    await saved(running);

    expect(posts(gh)).toHaveLength(0);
    expect(edits(gh)[0]?.[0]).toContain('repos/{owner}/{repo}/issues/comments/17');
  });

  it('waits for the run to start', async () => {
    const gh = fakeGitHub();
    const { saved } = setup({ gh });

    await saved({ ...running, status: 'queued' });

    expect(gh).not.toHaveBeenCalled();
  });

  it('links the pull request, and closes off with a summary once the run merges', async () => {
    const gh = fakeGitHub();
    const { saved, notes } = setup({ gh });
    await saved(running);

    await notes.finish({ record: { ...running, status: 'done', prUrl: PR }, merged: true });

    const body = edits(gh).at(-1)?.[0].at(-2) ?? '';
    expect(body).toContain(`Pull request: ${PR}`);
    expect(body).toMatch(/Merged: 2 commits over 1 pass/);
  });

  it('keeps the run going when GitHub fails, and warns', async () => {
    const gh = vi.fn<Exec>(async () => {
      throw new Error('gh: offline');
    });
    const { saved, save, warn } = setup({ gh });

    await saved(running);

    expect(save).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('gh: offline'));
  });
});

describe('createNotes: the evidence comment', () => {
  it.each([
    ['out of passes', { status: 'incomplete', error: null }],
    ['failed', { status: 'failed', error: 'boom' }],
    ['review not passed', { status: 'incomplete', error: 'Review not passed' }],
    ['blocked', { status: 'done', error: 'Not published: it changes .github/' }],
  ] as const)('posts one when the run is %s', async (_why, end) => {
    const gh = fakeGitHub();
    const { notes } = setup({ gh });

    await notes.finish({ record: { ...running, ...end }, merged: false });

    const evidence = posts(gh).filter(([args]) => args.some((arg) => arg.includes('### Evidence')));
    expect(evidence).toHaveLength(1);
    expect(evidence[0]?.[0].join(' ')).toContain('abc1234 feat: login');
  });

  it('posts none for a run that finished', async () => {
    const gh = fakeGitHub();
    const { notes } = setup({ gh });

    await notes.finish({ record: { ...running, status: 'done', prUrl: PR }, merged: true });

    expect(posts(gh).some(([args]) => args.some((arg) => arg.includes('### Evidence')))).toBe(
      false,
    );
  });

  it('posts none when an earlier process already did', async () => {
    const gh = fakeGitHub('17\n');
    const { notes } = setup({ gh });

    await notes.finish({ record: { ...running, status: 'failed', error: 'boom' }, merged: false });

    expect(posts(gh)).toHaveLength(0);
  });
});

describe('createNotes: the pull request', () => {
  const note = { note: '## Decisions\n- a map', failedCheck: null };

  it("writes the Notes section from the handoff note once the run's pull request opens", async () => {
    const gh = fakeGitHub();
    const { notes } = setup({ gh });

    await notes.finish({
      record: { ...running, status: 'done', prUrl: PR, handoff: note },
      merged: false,
    });

    expect(gh).toHaveBeenCalledWith([
      'pr',
      'edit',
      PR,
      '--body',
      expect.stringContaining('- a map'),
    ]);
  });

  it('updates an adopted pull request on every pass', async () => {
    const gh = fakeGitHub();
    const { save } = setup({ gh });
    const notes = createNotes({
      mode: 'issue-and-pr',
      tools: { gh, git: vi.fn<Exec>() },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      warn: vi.fn(),
    });
    const saved = notes.track({ save, pullOf: () => PR });

    await saved({ ...running, handoff: note });
    await saved({ ...running, handoff: { ...note, note: '## Decisions\n- a set' } });

    const pullEdits = gh.mock.calls.filter(([args]) => args[0] === 'pr' && args[1] === 'edit');
    expect(pullEdits).toHaveLength(2);
    expect(pullEdits.at(-1)?.[0].at(-1)).toContain('- a set');
  });
});

describe('createNotes: the notes setting', () => {
  const stuck = { ...running, status: 'failed', error: 'boom', prUrl: PR } as const;

  it('with pr-only, writes the pull request notes and nothing on the issue', async () => {
    const gh = fakeGitHub();
    const { saved, notes } = setup({ gh, mode: 'pr-only' });

    await saved(running);
    await notes.finish({
      record: { ...stuck, handoff: { note: '## Decisions\n- x', failedCheck: null } },
      merged: false,
    });

    expect(gh.mock.calls.map(([args]) => args.slice(0, 2).join(' '))).toEqual([
      'pr view',
      'pr edit',
    ]);
  });

  it('with off, writes nothing', async () => {
    const gh = fakeGitHub();
    const { saved, notes } = setup({ gh, mode: 'off' });

    await saved(running);
    await notes.finish({ record: stuck, merged: false });

    expect(gh).not.toHaveBeenCalled();
  });

  it('a brief run, with no issue, posts nothing to an issue', async () => {
    const gh = fakeGitHub();
    const { saved, notes } = setup({ gh });
    const brief = { ...running, issue: null, issueUrl: null };

    await saved(brief);
    await notes.finish({ record: { ...brief, status: 'failed', error: 'boom' }, merged: false });

    expect(gh).not.toHaveBeenCalled();
  });
});
