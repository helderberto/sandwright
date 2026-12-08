import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import { makeRun } from '#/test-support';

import { RunPane } from './run-pane.ts';

type Props = Parameters<typeof RunPane>[0];

const frame = ({ run, ...rest }: Partial<Props> & Pick<Props, 'run'>) => {
  const { lastFrame, unmount } = render(
    h(RunPane, { run, color: false, log: null, follow: false, logTop: 0, ...rest }),
  );
  const text = lastFrame() ?? '';
  unmount();
  return text;
};

const review = {
  round: 1,
  at: '2026-01-10T10:30:00.000Z',
  verdict: 'changes' as const,
  findings: [
    { file: 'src/sort.ts', line: 12, problem: 'Sorts in place' },
    { file: 'README.md', line: null, problem: 'Stale\u001B[2J usage' },
  ],
};

describe('RunPane', () => {
  it('shows the run title, status, branch and error', () => {
    const run = makeRun({ issue: { number: 7, title: 'Login' }, status: 'failed', error: 'Boom' });

    expect(frame({ run })).toMatch(/#7 Login\n✗ failed · \w{6} · sandwright\/dark-mode[\s\S]*Boom/);
  });

  it('leaves out the reason and next step for a run that needs nothing', () => {
    const text = frame({ run: makeRun({ status: 'done' }) });

    expect(text).not.toContain('Reason');
    expect(text).not.toContain('Next');
  });

  it('shows the reason and the recommended next step', () => {
    const run = makeRun({
      id: 'sandwright-7-login-20260110-1000',
      status: 'stopped',
      error: 'Stopped with sandwright stop',
      allowedActions: ['continue', 'discard'],
    });
    const text = frame({ run });

    expect(text).toMatch(/Reason: You stopped it/);
    expect(text).toMatch(/Next: stopped: continue where it left off/);
    expect(text).toMatch(/sandwright continue \w{6}/);
    expect(text).toMatch(/sandwright discard \w{6}/);
  });

  it('shows the findings of the last review', () => {
    const run = makeRun({ status: 'incomplete', reviews: [review] });
    const text = frame({ run });

    expect(text).toMatch(
      /Findings[\s\S]*src\/sort.ts:12 Sorts in place[\s\S]*README.md Stale usage/,
    );
  });

  it('shows no findings without a review', () => {
    expect(frame({ run: makeRun({ status: 'done' }) })).not.toContain('Findings');
  });

  it('shows the log folded into steps', () => {
    const run = makeRun({ id: 'r1', status: 'running', finishedAt: null });
    const rows = ['── Agent', 'Iteration 1/10', '── Checks', '✗ npm test (exit 1)'];
    const text = frame({ run, log: { runId: 'r1', rows } });

    expect(text).toMatch(/Log\n── Agent\nIteration 1\/10\n── Checks\n✗ npm test \(exit 1\)/);
  });

  it('shows the rows in view, and says when it follows', () => {
    const run = makeRun({ id: 'r1', status: 'running', finishedAt: null });
    const rows = Array.from({ length: 30 }, (_, i) => `row ${i}`);
    const text = frame({ run, log: { runId: 'r1', rows }, logTop: 10, follow: true });

    expect(text).toContain('Log · following');
    expect(text).toContain('row 10');
    expect(text).toContain('row 21');
    expect(text).not.toContain('row 9\n');
    expect(text).not.toContain('row 22');
  });

  it('says so while the log is empty or still loading', () => {
    expect(frame({ run: makeRun({}) })).toContain('No log yet.');
  });
});
