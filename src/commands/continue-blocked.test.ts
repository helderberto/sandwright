import { DEFAULT_LABEL_NAMES, type LabelNames } from '#/labels';
import { NOTE_CAP, type ActionResult, type StartedRun } from '#/actions';
import type { Exec } from '#/exec';
import { continueBlocked, type ReplyNote } from './continue-blocked.ts';

const RUN = '20261207-1000-fix-login-ab12';
const ASKED = { login: 'me', body: `<!-- sandwright:blocked:${RUN} -->\n**Blocked**` };
const LABEL_REMOVED = ['issue', 'edit', '7', '--remove-label', 'sandwright-blocked'];

interface Comment {
  readonly login: string;
  readonly body: string;
}

const fakeGitHub = (comments: readonly Comment[]) =>
  vi.fn<Exec>(async (args) => {
    const [command, path = ''] = args;
    if (command === 'issue') {
      return args[1] === 'list' ? '7\n' : '';
    }
    if (path.endsWith('/comments')) {
      return comments.map((comment) => JSON.stringify(comment)).join('\n');
    }
    return path.includes('/ana/') || path.includes('/me/') ? 'write\n' : 'read\n';
  });

const setup = ({
  comments,
  issueOf = 7,
  hasBlockedRun = true,
  labels = DEFAULT_LABEL_NAMES,
}: {
  comments: readonly Comment[];
  issueOf?: number | null;
  hasBlockedRun?: boolean;
  labels?: LabelNames;
}) => {
  const gh = fakeGitHub(comments);
  const resume = vi.fn<(reply: ReplyNote) => Promise<ActionResult<StartedRun>>>(async () => ({
    ok: true,
    message: 'Continuing',
    pid: 1,
    logPath: '/logs/1.log',
  }));
  const warn = vi.fn();
  const run = () =>
    continueBlocked({
      gh,
      labels,
      runs: { issueOf: async () => issueOf, hasBlockedRun: async () => hasBlockedRun, resume },
      log: vi.fn(),
      warn,
    });
  return { gh, resume, warn, run };
};

describe('continueBlocked', () => {
  it('clears the label from an issue with no blocked run, and continues nothing', async () => {
    const { gh, resume, run } = setup({ comments: [], hasBlockedRun: false });

    expect(await run()).toEqual([]);
    expect(gh).toHaveBeenCalledWith(LABEL_REMOVED);
    expect(resume).not.toHaveBeenCalled();
  });

  it("continues the run with a writer's reply as its note, and removes the label", async () => {
    const { gh, resume, run } = setup({ comments: [ASKED, { login: 'ana', body: 'Use blue.' }] });

    expect(await run()).toEqual([7]);
    expect(resume).toHaveBeenCalledWith({ runId: RUN, note: 'Use blue.', from: 'ana' });
    expect(gh).toHaveBeenCalledWith(LABEL_REMOVED);
    expect(gh.mock.invocationCallOrder.at(-1)).toBeLessThan(
      resume.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('leaves the run blocked on a reply from someone without write access', async () => {
    const { gh, resume, run } = setup({ comments: [ASKED, { login: 'bob', body: 'Use red.' }] });

    expect(await run()).toEqual([]);
    expect(resume).not.toHaveBeenCalled();
    expect(gh).not.toHaveBeenCalledWith(LABEL_REMOVED);
  });

  it('leaves the run blocked on a reply posted before the blocked comment', async () => {
    const { resume, run } = setup({ comments: [{ login: 'ana', body: 'Use blue.' }, ASKED] });

    await run();

    expect(resume).not.toHaveBeenCalled();
  });

  it("leaves a run this machine doesn't know to the machine that ran it", async () => {
    const { gh, resume, run } = setup({
      comments: [ASKED, { login: 'ana', body: 'Use blue.' }],
      issueOf: null,
    });

    await run();

    expect(resume).not.toHaveBeenCalled();
    expect(gh).not.toHaveBeenCalledWith(LABEL_REMOVED);
  });

  it('leaves a run alone when it belongs to another issue', async () => {
    const { gh, resume, run } = setup({
      comments: [ASKED, { login: 'ana', body: 'Use blue.' }],
      issueOf: 8,
    });

    expect(await run()).toEqual([]);
    expect(resume).not.toHaveBeenCalled();
    expect(gh).not.toHaveBeenCalledWith(LABEL_REMOVED);
  });

  it('trims a long reply to the note cap', async () => {
    const { resume, run } = setup({ comments: [ASKED, { login: 'ana', body: 'a'.repeat(5000) }] });

    await run();

    const note = resume.mock.calls[0]?.[0].note ?? '';
    expect(note.startsWith('aaa')).toBe(true);
    expect(note.length).toBe(NOTE_CAP);
  });

  it('warns when GitHub fails, and goes on', async () => {
    const { gh, warn, run } = setup({ comments: [] });
    gh.mockRejectedValue(new Error('gh: offline'));

    await run();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('gh: offline'));
  });
});

describe('continueBlocked with a mapped waiting label', () => {
  it('removes the mapped label', async () => {
    const { gh, run } = setup({
      comments: [ASKED, { login: 'ana', body: 'Use blue.' }],
      labels: { ...DEFAULT_LABEL_NAMES, waiting: 'paused' },
    });

    await run();

    expect(gh).toHaveBeenCalledWith(['issue', 'edit', '7', '--remove-label', 'paused']);
  });
});
