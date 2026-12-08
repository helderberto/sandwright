import { logSteps } from './log-steps.ts';

const WORKTREE = '/Users/me/code/my-app/.sandcastle/worktrees/sandwright-dark-mode-20260110-1000';

describe('logSteps', () => {
  it('tells agent text, tool calls, check results and progress apart', () => {
    const lines = [
      '--- Run started: 2026-01-10T10:00:05.000Z ---',
      'Iteration 1/10',
      'I will read the code first.',
      'Then write a test.',
      'Bash(npm test)',
      '',
      'sandwright: check: npm run lint',
      'All clean',
      'sandwright: exit 0: npm run lint',
      'sandwright: check: npm test',
      '1 failed',
      'sandwright: exit 1: npm test',
    ];

    expect(logSteps({ lines, worktree: WORKTREE })).toEqual([
      { kind: 'status', text: '--- Run started: 2026-01-10T10:00:05.000Z ---' },
      { kind: 'status', text: 'Iteration 1/10' },
      { kind: 'agent', text: 'I will read the code first.\nThen write a test.' },
      { kind: 'tool', name: 'Bash', args: 'npm test', summary: 'npm test', folded: false },
      { kind: 'check', command: 'npm run lint', output: 'All clean', exitCode: 0 },
      { kind: 'check', command: 'npm test', output: '1 failed', exitCode: 1 },
    ]);
  });

  it('folds a long or multi-line tool call to its first line', () => {
    const long = `grep -rn "something" ${'src/'.repeat(40)}`;
    const lines = [`Bash(${long})`, "Bash(cat <<'EOF' > a.txt", 'hello', 'EOF)'];

    expect(logSteps({ lines, worktree: WORKTREE })).toEqual([
      { kind: 'tool', name: 'Bash', args: long, summary: `${long.slice(0, 100)}…`, folded: true },
      {
        kind: 'tool',
        name: 'Bash',
        args: "cat <<'EOF' > a.txt\nhello\nEOF",
        summary: "cat <<'EOF' > a.txt",
        folded: true,
      },
    ]);
  });

  it('shortens the worktree path', () => {
    const lines = [`Bash(cd ${WORKTREE} && ls ${WORKTREE}/src)`, `Edited ${WORKTREE}/a.ts`];

    expect(logSteps({ lines, worktree: WORKTREE })).toEqual([
      {
        kind: 'tool',
        name: 'Bash',
        args: 'cd <worktree> && ls <worktree>/src',
        summary: 'cd <worktree> && ls <worktree>/src',
        folded: false,
      },
      { kind: 'agent', text: 'Edited <worktree>/a.ts' },
    ]);
  });

  it('leaves the raw lines unchanged', () => {
    const lines = Object.freeze([`Bash(ls ${WORKTREE})`, 'done']);

    logSteps({ lines, worktree: WORKTREE });

    expect(lines).toEqual([`Bash(ls ${WORKTREE})`, 'done']);
  });

  it('shows a check still running, and a call cut off by the log tail', () => {
    const lines = ['sandwright: check: npm test', 'running', 'Bash(echo "a', 'b'];

    expect(logSteps({ lines: lines.slice(0, 2), worktree: WORKTREE })).toEqual([
      { kind: 'check', command: 'npm test', output: 'running', exitCode: null },
    ]);
    expect(logSteps({ lines: lines.slice(2), worktree: WORKTREE })).toEqual([
      { kind: 'tool', name: 'Bash', args: 'echo "a\nb', summary: 'echo "a', folded: true },
    ]);
  });
});
