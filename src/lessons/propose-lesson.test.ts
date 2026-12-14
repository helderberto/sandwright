import type { Exec } from '#/exec';
import { proposeLesson } from './propose-lesson.ts';
import type { LessonEvent } from './types.ts';

const event: LessonEvent = {
  kind: 'revert',
  runId: 'run-a',
  pr: 'https://github.com/me/app/pull/9',
  excerpt: '+ bad',
};

const TOKEN = ['sk', 'live', 'f'.repeat(24)].join('_');

const setup = ({ answer, file = '- Existing rule.\n' }: { answer: string; file?: string }) => {
  const calls: string[] = [];
  const git = vi.fn<Exec>(async (args) => {
    calls.push(args.join(' '));
    return args[0] === 'show' ? file : '';
  });
  const gh = vi.fn<Exec>(async (args) => {
    calls.push(args.join(' '));
    return 'https://github.com/me/app/pull/20\n';
  });
  const ask = vi.fn(async () => answer);
  const write = vi.fn(async () => undefined);
  const tools = { git, gh, ask, write, secrets: [], workDir: '/tmp/lessons-wt', base: 'main' };
  return { calls, ask, write, tools };
};

describe('proposeLesson', () => {
  it('opens a pull request that appends the rule to the instructions file', async () => {
    const { calls, write, tools } = setup({ answer: '<lesson>Mock the clock.</lesson>' });

    const result = await proposeLesson({ event, file: 'AGENTS.md', tools });

    expect(result).toEqual({ kind: 'opened', url: 'https://github.com/me/app/pull/20' });
    expect(write).toHaveBeenCalledWith(
      '/tmp/lessons-wt/AGENTS.md',
      '- Existing rule.\n- Mock the clock.\n',
    );
    expect(calls).toContain('-C /tmp/lessons-wt push origin lessons/run-a-revert');
    const create = calls.find((call) => call.startsWith('pr create')) ?? '';
    expect(create).toContain('--base main');
    expect(create).toContain('--head lessons/run-a-revert');
    expect(create).toContain('Mock the clock.');
    expect(create).toContain('run-a');
    expect(create).toContain('https://github.com/me/app/pull/9');
    expect(create).toContain('+ bad');
  });

  it('never pushes to the base branch', async () => {
    const { calls, tools } = setup({ answer: '<lesson>Mock the clock.</lesson>' });

    await proposeLesson({ event, file: 'AGENTS.md', tools });

    expect(calls.filter((call) => / push /.test(call))).toEqual([
      '-C /tmp/lessons-wt push origin lessons/run-a-revert',
    ]);
  });

  it('drops a rule that duplicates an existing line', async () => {
    const { calls, write, tools } = setup({ answer: '<lesson>Existing rule</lesson>' });

    await expect(proposeLesson({ event, file: 'AGENTS.md', tools })).resolves.toEqual({
      kind: 'skipped',
      reason: 'duplicate',
    });
    expect(write).not.toHaveBeenCalled();
    expect(calls.some((call) => call.startsWith('worktree add'))).toBe(false);
  });

  it('drops a pass that drafts no rule', async () => {
    const { tools } = setup({ answer: '<lesson>none</lesson>' });

    await expect(proposeLesson({ event, file: 'AGENTS.md', tools })).resolves.toEqual({
      kind: 'skipped',
      reason: 'no rule',
    });
  });

  it('starts a missing instructions file', async () => {
    const { write, tools } = setup({ answer: '<lesson>Mock the clock.</lesson>' });
    tools.git.mockImplementation(async (args) => {
      if (args[0] === 'show') {
        throw new Error('missing');
      }
      return '';
    });

    await proposeLesson({ event, file: 'AGENTS.md', tools });

    expect(write).toHaveBeenCalledWith('/tmp/lessons-wt/AGENTS.md', '- Mock the clock.\n');
  });

  it('removes its worktree and branch when the pull request fails', async () => {
    const { calls, tools } = setup({ answer: '<lesson>Mock the clock.</lesson>' });
    tools.gh.mockRejectedValue(new Error('boom'));

    await expect(proposeLesson({ event, file: 'AGENTS.md', tools })).rejects.toThrow('boom');
    expect(calls).toContain('worktree remove --force /tmp/lessons-wt');
    expect(calls).toContain('push origin --delete lessons/run-a-revert');
  });

  it('drops a rule that holds a secret, writing and pushing nothing', async () => {
    const { calls, write, tools } = setup({ answer: `<lesson>Use ${TOKEN} to log in.</lesson>` });

    await expect(proposeLesson({ event, file: 'AGENTS.md', tools })).resolves.toEqual({
      kind: 'skipped',
      reason: 'secret',
    });
    expect(write).not.toHaveBeenCalled();
    expect(calls.some((call) => call.startsWith('worktree add'))).toBe(false);
  });

  it("drops a rule that holds one of the agent's own secret values", async () => {
    const { tools } = setup({ answer: '<lesson>The key is hunter2hunter2.</lesson>' });

    await expect(
      proposeLesson({ event, file: 'AGENTS.md', tools: { ...tools, secrets: ['hunter2hunter2'] } }),
    ).resolves.toEqual({ kind: 'skipped', reason: 'secret' });
  });

  it('redacts secrets from the evidence in the pull request body', async () => {
    const { calls, tools } = setup({ answer: '<lesson>Mock the clock.</lesson>' });

    await proposeLesson({
      event: { ...event, excerpt: `+ key=${TOKEN} and pw=hunter2hunter2` },
      file: 'AGENTS.md',
      tools: { ...tools, secrets: ['hunter2hunter2'] },
    });

    const create = calls.find((call) => call.startsWith('pr create')) ?? '';
    expect(create).not.toContain(TOKEN);
    expect(create).not.toContain('hunter2hunter2');
    expect(create).toContain('***');
  });
});
