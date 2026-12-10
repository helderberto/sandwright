import { activityOf } from './agent-activity.ts';

const TOKEN = ['sk', 'live', 'f'.repeat(24)].join('_');

const assistant = (...content: readonly object[]) =>
  JSON.stringify({ type: 'assistant', message: { role: 'assistant', content } });

const tool = (name: string, input: object) =>
  assistant({ type: 'tool_use', id: 't1', name, input });

const WORKTREE = '/home/me/app/.sandwright/worktrees/fix-login-20261205-0930';
const OLD_WORKTREE = '/home/me/app/.sandcastle/worktrees/fix-login-20261205-0930';

describe('activityOf', () => {
  it("takes an agent message's first line", () => {
    expect(
      activityOf(assistant({ type: 'text', text: '\nLooking at the login form.\nThen…' })),
    ).toBe('Looking at the login form.');
  });

  it.each([
    ['Edit', { file_path: `${WORKTREE}/src/x.ts` }, 'Editing src/x.ts'],
    ['Write', { file_path: `${WORKTREE}/src/y.ts` }, 'Editing src/y.ts'],
    ['MultiEdit', { file_path: 'src/z.ts' }, 'Editing src/z.ts'],
    ['Read', { file_path: `${WORKTREE}/README.md` }, 'Reading README.md'],
    ['Edit', { file_path: `${OLD_WORKTREE}/src/x.ts` }, 'Editing src/x.ts'],
    ['Bash', { command: 'pnpm test\n--run' }, 'Running pnpm test'],
    ['Grep', { pattern: 'login' }, 'Searching login'],
    ['TodoWrite', { todos: [] }, 'Using TodoWrite'],
  ])('names a %s call by what it does', (name, input, expected) => {
    expect(activityOf(tool(name, input))).toBe(expected);
  });

  it('takes the last step of a message with several', () => {
    expect(
      activityOf(
        assistant(
          { type: 'text', text: 'Running the tests.' },
          { type: 'tool_use', name: 'Bash', input: { command: 'npm test' } },
        ),
      ),
    ).toBe('Running npm test');
  });

  it("names a check sandwright runs from the log's check line", () => {
    expect(activityOf('sandwright: check: npm run lint')).toBe('Checking npm run lint');
  });

  it('cuts a long step to one short line', () => {
    const text = activityOf(assistant({ type: 'text', text: 'a'.repeat(300) })) ?? '';

    expect(text).toHaveLength(120);
    expect(text.endsWith('…')).toBe(true);
  });

  it('masks a token in a command', () => {
    expect(activityOf(tool('Bash', { command: `curl -H ${TOKEN}` }))).not.toContain(TOKEN);
  });

  it.each([
    ['a tool result', JSON.stringify({ type: 'user', message: { content: [] } })],
    ['an empty message', assistant()],
    ['plain text', 'Iteration 2/10'],
    ['broken JSON', '{"type":"assistant"'],
  ])('names nothing for %s', (_, line) => {
    expect(activityOf(line)).toBeNull();
  });
});
