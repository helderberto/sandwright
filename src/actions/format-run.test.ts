import { shortRunId } from '#/shared';
import { runRecord } from '#/test-support';
import { formatRun } from './format-run.ts';

const record = runRecord({ status: 'done', commits: 2, error: null });

describe('formatRun', () => {
  it("names the run's id, status, task, branch and commits", () => {
    expect(formatRun(record)).toEqual([
      `ID       ${shortRunId(record.id)}  ${record.id}`,
      'Status   done',
      'Task     fix-login',
      `Branch   ${record.branch}`,
      'Commits  2',
    ]);
  });

  it('adds its pull request and its error when it has them', () => {
    const lines = formatRun({
      ...record,
      prUrl: 'https://github.com/me/app/pull/9',
      error: 'Not published: it proposes a change to a guarded path',
    });

    expect(lines).toContain('PR       https://github.com/me/app/pull/9');
    expect(lines).toContain('Error    Not published: it proposes a change to a guarded path');
  });

  it("names a blocked run's error as what it needs", () => {
    const lines = formatRun({ ...record, status: 'blocked', error: 'Needs a token.' });

    expect(lines).toContain('Blocked  Needs a token.');
  });

  it('ends with the proposal for a person to apply, as written', () => {
    const lines = formatRun({ ...record, proposal: 'In `ci.yml`, set:\n  timeout-minutes: 30' });

    expect(lines.slice(-4)).toEqual([
      '',
      'Proposal, for you to apply to the branch:',
      'In `ci.yml`, set:',
      '  timeout-minutes: 30',
    ]);
  });

  it("shows the latest handoff note as the agent's, masked", () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const lines = formatRun({
      ...record,
      handoff: { note: `## Next\n\nRotate ${token}`, failedCheck: null },
    });

    expect(lines.slice(-5)).toEqual([
      '',
      'Handoff note, written by the agent, not checked:',
      '## Next',
      '',
      'Rotate ***',
    ]);
  });

  it('shows the note before the proposal', () => {
    const lines = formatRun({
      ...record,
      handoff: { note: 'Next.', failedCheck: null },
      proposal: 'Set it.',
    });

    expect(lines.indexOf('Next.')).toBeLessThan(lines.indexOf('Set it.'));
  });

  it('shows no note section for a run without one', () => {
    expect(formatRun({ ...record, handoff: { note: '', failedCheck: null } })).toHaveLength(5);
  });
});
