import { DEFAULT_LABEL_NAMES } from '#/labels';
import { NOTE_CAP, type ActionResult, type StartedRun } from '#/actions';
import type { Exec } from '#/exec';
import { continueBlocked, type ReplyNote } from './continue-blocked.ts';

const RUN = '20261207-1000-fix-login-ab12';
const PLAN = {
  id: 55,
  login: 'me',
  body: `<!-- sandwright:blocked:${RUN} -->\n<!-- sandwright:plan -->\n## Approach\n- add it\n<!-- /sandwright:plan -->`,
};
const WAITING_REMOVED = ['issue', 'edit', '7', '--remove-label', 'sandwright-blocked'];
const OK_ADDED = ['issue', 'edit', '7', '--add-label', 'plan-ok'];

interface Comment {
  readonly id: number;
  readonly login: string;
  readonly body: string;
}

const setup = ({
  comments = [PLAN],
  reactors = [],
  labeledBy = [],
}: {
  comments?: readonly Comment[];
  reactors?: readonly string[];
  labeledBy?: readonly string[];
}) => {
  const gh = vi.fn<Exec>(async (args) => {
    const [command, path = ''] = args;
    if (command === 'issue') {
      return args[1] === 'list' ? '7\n' : '';
    }
    if (command === 'label') {
      return '';
    }
    if (path.endsWith('/comments')) {
      return comments.map((comment) => JSON.stringify(comment)).join('\n');
    }
    if (path.endsWith('/reactions')) {
      return reactors.join('\n');
    }
    if (path.endsWith('/events')) {
      return labeledBy.join('\n');
    }
    return path.includes('/collaborators/eve/') ? 'read\n' : 'write\n';
  });
  const resume = vi.fn<(reply: ReplyNote) => Promise<ActionResult<StartedRun>>>(async () => ({
    ok: true,
    message: 'Continuing',
    pid: 1,
    logPath: '/logs/1.log',
  }));
  const run = () =>
    continueBlocked({
      gh,
      labels: DEFAULT_LABEL_NAMES,
      runs: { issueOf: async () => 7, hasBlockedRun: async () => true, resume },
      log: vi.fn(),
      warn: vi.fn(),
    });
  return { gh, resume, run };
};

describe('continueBlocked on a plan', () => {
  it("builds the plan after a writer's reaction: labels it approved, and notes the plan", async () => {
    const { gh, resume, run } = setup({ reactors: ['me'] });

    expect(await run()).toEqual([7]);
    expect(gh).toHaveBeenCalledWith(OK_ADDED);
    expect(gh).toHaveBeenCalledWith(WAITING_REMOVED);
    expect(resume).toHaveBeenCalledWith({
      runId: RUN,
      note: 'A writer approved your plan. Build it as written.\n\n## Approach\n- add it',
      from: 'me',
    });
    const labelled = gh.mock.calls.findIndex(([args]) => args.join(' ') === OK_ADDED.join(' '));
    expect(gh.mock.invocationCallOrder[labelled]).toBeLessThan(
      resume.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("builds the plan after a writer's label, which is already on the issue", async () => {
    const { gh, resume, run } = setup({ labeledBy: ['labeled me'] });

    expect(await run()).toEqual([7]);
    expect(gh).not.toHaveBeenCalledWith(OK_ADDED);
    expect(resume).toHaveBeenCalledWith(expect.objectContaining({ runId: RUN, from: 'me' }));
  });

  it('keeps waiting when only someone without write access approved', async () => {
    const { gh, resume, run } = setup({ reactors: ['eve'], labeledBy: ['labeled eve'] });

    expect(await run()).toEqual([]);
    expect(resume).not.toHaveBeenCalled();
    expect(gh).not.toHaveBeenCalledWith(WAITING_REMOVED);
  });

  it("asks for a revised plan on a writer's reply, noting the plan and the changes", async () => {
    const { gh, resume, run } = setup({
      comments: [PLAN, { id: 56, login: 'ana', body: 'Also cover the API.' }],
    });

    expect(await run()).toEqual([7]);
    expect(gh).not.toHaveBeenCalledWith(OK_ADDED);
    expect(resume).toHaveBeenCalledWith({
      runId: RUN,
      note: 'Your plan:\n## Approach\n- add it\n\nThe changes asked:\nAlso cover the API.',
      from: 'ana',
    });
  });

  it('keeps a long plan out of the way of the changes asked, within the note cap', async () => {
    const long = { ...PLAN, body: PLAN.body.replace('- add it', 'p'.repeat(1800)) };
    const { resume, run } = setup({
      comments: [long, { id: 56, login: 'ana', body: 'c'.repeat(900) }],
    });

    await run();

    const note = resume.mock.calls[0]?.[0].note ?? '';
    expect(note.length).toBeLessThanOrEqual(NOTE_CAP);
    expect(note).toContain('c'.repeat(900));
  });
});
