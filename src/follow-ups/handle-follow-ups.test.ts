import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { followUpMarker, handledMarker } from './constants.ts';
import { handleFollowUps } from './handle-follow-ups.ts';

interface Comment {
  readonly id: string;
  readonly login: string;
  readonly body: string;
}

const issue = ({
  boxes = '- [ ] Run it on a Mac',
  comments = [],
}: {
  boxes?: string;
  comments?: readonly Comment[];
}) => ({
  number: 12,
  title: 'Check by hand: Sort (#670)',
  url: 'https://github.com/me/app/issues/12',
  body: [
    '## Criteria only a person can check',
    boxes,
    'Pull request: https://github.com/me/app/pull/9\nOriginal issue: #670',
    followUpMarker('run-1'),
    'Built by sandwright.',
  ].join('\n\n'),
  comments: comments.map(({ id, login, body }) => ({ id, author: { login }, body })),
});

const setup = ({
  owner = 'me',
  ...rest
}: {
  owner?: string;
  boxes?: string;
  comments?: readonly Comment[];
}) => {
  const gh = vi.fn<Exec>(async (args) => {
    if (args[0] === 'api') {
      return `${owner}\n`;
    }
    if (args[0] === 'issue' && args[1] === 'list') {
      return JSON.stringify([issue(rest)]);
    }
    return args[1] === 'create' ? 'https://github.com/me/app/issues/20\n' : '';
  });
  const revert = vi.fn(async () => ({ ok: true as const, message: 'Opened https://x/pull/30' }));
  const run = () =>
    handleFollowUps({ gh, labels: DEFAULT_LABEL_NAMES, revert, log: vi.fn(), warn: vi.fn() });
  return { gh, revert, run };
};

const calls = (gh: ReturnType<typeof setup>['gh'], verb: string) =>
  gh.mock.calls.map(([args]) => args).filter((args) => `${args[0]} ${args[1]}` === verb);

describe('handleFollowUps, a failure', () => {
  it('opens an agent-ready fix issue with the note and the criteria, and links it back', async () => {
    const { gh, run } = setup({
      comments: [{ id: 'C1', login: 'me', body: 'fail: the sort flips on Safari' }],
    });

    await run();

    const [create] = calls(gh, 'issue create');
    expect(create?.[create.indexOf('--label') + 1]).toBe('agent-ready');
    const body = create?.[create.indexOf('--body') + 1] ?? '';
    expect(body).toContain('the sort flips on Safari');
    expect(body).toContain('- [ ] Run it on a Mac');
    expect(body).toContain('run-1');
    expect(body).toContain('https://github.com/me/app/pull/9');
    const replies = calls(gh, 'issue comment').map((args) => args.at(-1) ?? '');
    expect(replies[0]).toContain(handledMarker('C1'));
    expect(replies.at(-1)).toContain('https://github.com/me/app/issues/20');
  });

  it('uses the label name the project maps, never a hard-coded one', async () => {
    const gh = vi.fn<Exec>(async (args) =>
      args[0] === 'api'
        ? 'me'
        : args[1] === 'list'
          ? JSON.stringify([issue({ comments: [{ id: 'C1', login: 'me', body: 'fail: x' }] })])
          : 'url',
    );

    await handleFollowUps({
      gh,
      labels: { ...DEFAULT_LABEL_NAMES, ready: 'go' },
      revert: vi.fn(),
      log: vi.fn(),
      warn: vi.fn(),
    });

    const create = gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'create');
    expect(create?.[create.indexOf('--label') + 1]).toBe('go');
  });

  it('ignores a fail: from anyone but the authenticated user', async () => {
    const { gh, revert, run } = setup({
      comments: [
        { id: 'C1', login: 'stranger', body: 'fail: nope' },
        { id: 'C2', login: 'stranger', body: 'revert: now' },
      ],
    });

    await run();

    expect(calls(gh, 'issue create')).toEqual([]);
    expect(calls(gh, 'issue comment')).toEqual([]);
    expect(revert).not.toHaveBeenCalled();
  });

  it('acts once on a comment it already handled', async () => {
    const { gh, run } = setup({
      comments: [
        { id: 'C1', login: 'me', body: 'fail: x' },
        { id: 'C9', login: 'me', body: `${handledMarker('C1')}\nHandling` },
      ],
    });

    await run();

    expect(calls(gh, 'issue create')).toEqual([]);
  });
});

describe('handleFollowUps, a revert', () => {
  it('reverts the run, then says what happened', async () => {
    const { gh, revert, run } = setup({
      comments: [{ id: 'C1', login: 'me', body: 'Revert: it broke login' }],
    });

    await run();

    expect(revert).toHaveBeenCalledWith('run-1');
    expect(calls(gh, 'issue comment').at(-1)?.at(-1)).toContain('https://x/pull/30');
  });

  it('is ignored for anyone but the authenticated user', async () => {
    const { revert, run } = setup({
      comments: [{ id: 'C1', login: 'stranger', body: 'revert: it broke login' }],
    });

    await run();

    expect(revert).not.toHaveBeenCalled();
  });
});

describe('handleFollowUps, ticked boxes', () => {
  it('closes a follow-up once every box is ticked', async () => {
    const { gh, run } = setup({ boxes: '- [x] One\n- [X] Two' });

    await run();

    expect(calls(gh, 'issue close')).toHaveLength(1);
  });

  it('leaves it open while a box is unticked', async () => {
    const { gh, run } = setup({ boxes: '- [x] One\n- [ ] Two' });

    await run();

    expect(calls(gh, 'issue close')).toEqual([]);
  });
});
