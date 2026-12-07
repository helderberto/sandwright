import { shortRunId } from '#/shared';

import { makeRun } from '@/test-support/make-run';

import { claudeBlock, CLAUDE_LOG_LINES } from './claude-block';

const run = makeRun({
  id: 'sandwright-dark-mode-1000',
  status: 'incomplete',
  issue: { number: 19, title: 'Dark mode' },
  error: null,
  allowedActions: ['continue', 'retry', 'discard'],
});

describe('claudeBlock', () => {
  it('holds what Claude Code needs to pick the run up', () => {
    const lines = ['sandwright: check: npm test', '1 failed', 'sandwright: exit 1: npm test'];

    expect(claudeBlock({ run, lines })).toBe(
      [
        'A sandwright run needs attention. Help me fix it.',
        '',
        'Run: sandwright-dark-mode-1000',
        'Task: #19 Dark mode',
        'Repo: /Users/me/code/my-app',
        'Branch: sandwright/dark-mode-20260110-1000',
        'Status: incomplete',
        'Error: none',
        'Failed check: npm test',
        'Log: /Users/me/.local/state/sandwright/logs/dark-mode-20260110-1000.log',
        '',
        'Suggested commands:',
        `sandwright continue ${shortRunId('sandwright-dark-mode-1000')}`,
        `sandwright discard ${shortRunId('sandwright-dark-mode-1000')}`,
        '',
        'Last 3 log lines:',
        '```',
        ...lines,
        '```',
      ].join('\n'),
    );
  });

  it('leaves out the failed check when the last check passed', () => {
    const lines = ['sandwright: check: npm test', 'ok', 'sandwright: exit 0: npm test'];

    expect(claudeBlock({ run, lines })).not.toContain('Failed check');
  });

  it('keeps only the last 80 log lines', () => {
    const lines = Array.from({ length: 100 }, (_, index) => `line ${index}`);

    const block = claudeBlock({ run, lines });

    expect(CLAUDE_LOG_LINES).toBe(80);
    expect(block).toContain('Last 80 log lines:');
    expect(block).toContain('line 20\n');
    expect(block).not.toContain('line 19\n');
  });

  it('masks secrets, as the logs are', () => {
    const token = ['ghp', 'a'.repeat(20)].join('_');

    const block = claudeBlock({
      run: { ...run, error: `push failed with ${token}` },
      lines: [`export TOKEN=${token}`],
    });

    expect(block).not.toContain(token);
    expect(block).toContain('Error: push failed with ***');
    expect(block).toContain('export TOKEN=***');
  });

  it('says when nothing was logged and nothing is suggested', () => {
    const block = claudeBlock({ run: { ...run, allowedActions: [] }, lines: [] });

    expect(block).toContain('Suggested commands:\nnone');
    expect(block).toContain('Log lines: none, the run failed before its agent started');
  });
});
