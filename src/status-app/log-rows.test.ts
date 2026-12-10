import { logRows } from './log-rows.ts';

const WORKTREE = '/code/app/.sandwright/worktrees/sandwright-docs-20260110-1000';

describe('logRows', () => {
  it('folds the log into setup, agent, checks and review', () => {
    const lines = [
      '--- Run started: 2026-01-10T10:00:05.000Z ---',
      'Iteration 1/10',
      'I will read the code first.',
      `Bash(cat <<'EOF' > ${WORKTREE}/a.txt`,
      'hello',
      'EOF)',
      'sandwright: check: npm run lint',
      'All clean',
      'sandwright: exit 0: npm run lint',
      'sandwright: check: npm test',
      '1 failed',
      'sandwright: exit 1: npm test',
      'sandwright: review by opus',
      'sandwright: review: changes',
    ];

    expect(logRows({ lines, worktree: WORKTREE })).toEqual([
      '── Setup',
      '--- Run started: 2026-01-10T10:00:05.000Z ---',
      '── Agent',
      'Iteration 1/10',
      'I will read the code first.',
      "› Bash cat <<'EOF' > <worktree>/a.txt",
      '── Checks',
      '✓ npm run lint',
      '✗ npm test (exit 1)',
      '── Review',
      'sandwright: review by opus',
      'sandwright: review: changes',
    ]);
  });

  it('marks a check still running', () => {
    const lines = ['sandwright: check: npm test', 'running'];

    expect(logRows({ lines, worktree: WORKTREE })).toEqual(['── Checks', '… npm test']);
  });

  it('starts a new agent step on the next pass', () => {
    const lines = ['sandwright: check: npm test', 'sandwright: exit 0: npm test', 'Iteration 2/10'];

    expect(logRows({ lines, worktree: WORKTREE })).toEqual([
      '── Checks',
      '✓ npm test',
      '── Agent',
      'Iteration 2/10',
    ]);
  });

  it('strips control sequences from each line', () => {
    const lines = ['Iteration 1/10', 'moved\u001B[2J here'];

    expect(logRows({ lines, worktree: WORKTREE })).toEqual([
      '── Agent',
      'Iteration 1/10',
      'moved here',
    ]);
  });

  it('shows nothing for an empty log', () => {
    expect(logRows({ lines: [], worktree: WORKTREE })).toEqual([]);
  });
});
