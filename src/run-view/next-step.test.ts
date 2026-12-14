import { shortRunId } from '#/shared';

import { makeRun } from '#/test-support';

import { nextStep } from './next-step.ts';

const UNFINISHED = ['continue', 'retry', 'discard'] as const;
const short = shortRunId('r1');

describe('nextStep', () => {
  it('sends a plan to its issue for approval, never to continue', () => {
    const run = makeRun({
      id: 'r1',
      status: 'blocked',
      error: 'Plan for approval: 1. Do x',
      allowedActions: UNFINISHED,
    });

    expect(nextStep(run)).toEqual({
      hint: 'plan: approve it on its issue',
      commands: [`sandwright discard ${short}`],
    });
  });

  it('retries a run that failed, as infra to fix first', () => {
    expect(nextStep(makeRun({ id: 'r1', status: 'failed', allowedActions: UNFINISHED }))).toEqual({
      hint: 'infra: fix the cause, then retry',
      commands: [`sandwright retry ${short}`, `sandwright discard ${short}`],
    });
  });

  it('continues a failed run whose cause says the branch keeps its work', () => {
    const run = makeRun({
      id: 'r1',
      status: 'failed',
      allowedActions: UNFINISHED,
      error: "`pnpm test` fails on the base branch main, so the run didn't start.",
    });

    expect(nextStep(run)).toEqual({
      hint: 'Fix the check on the base branch, then continue',
      commands: [`sandwright continue ${short}`, `sandwright discard ${short}`],
    });
  });

  it('continues a run whose checks failed or that ran out of passes', () => {
    expect(
      nextStep(makeRun({ id: 'r1', status: 'incomplete', allowedActions: UNFINISHED })),
    ).toEqual({
      hint: 'checks failed or out of passes: continue where it left off',
      commands: [`sandwright continue ${short}`, `sandwright discard ${short}`],
    });
  });

  it('retries an incomplete run whose error says to retry, as the dashboard recommends', () => {
    const run = makeRun({
      id: 'r1',
      status: 'incomplete',
      allowedActions: UNFINISHED,
      error: 'Agent was idle for 600 seconds',
    });

    expect(nextStep(run)).toMatchObject({
      commands: [`sandwright retry ${short}`, `sandwright discard ${short}`],
    });
  });

  it('only offers discard for a stop a person has to review', () => {
    const run = makeRun({
      id: 'r1',
      status: 'failed',
      allowedActions: UNFINISHED,
      error: 'it proposes a change to a guarded path',
    });

    expect(nextStep(run)?.commands).toEqual([`sandwright discard ${short}`]);
  });

  it.each(['stopped', 'interrupted'] as const)('continues a run that was %s', (status) => {
    expect(nextStep(makeRun({ id: 'r1', status, allowedActions: UNFINISHED }))).toEqual({
      hint: `${status}: continue where it left off`,
      commands: [`sandwright continue ${short}`, `sandwright discard ${short}`],
    });
  });

  it('continues a blocked run once a person gave it what it needs', () => {
    expect(nextStep(makeRun({ id: 'r1', status: 'blocked', allowedActions: UNFINISHED }))).toEqual({
      hint: 'blocked: give it what it asks for, then continue',
      commands: [`sandwright continue ${short}`, `sandwright discard ${short}`],
    });
  });

  it('offers only what the run allows', () => {
    expect(
      nextStep(makeRun({ id: 'r1', status: 'failed', allowedActions: ['continue', 'discard'] })),
    ).toMatchObject({ commands: [`sandwright discard ${short}`] });
  });

  it.each(['queued', 'running', 'done'] as const)('suggests nothing for a %s run', (status) => {
    expect(nextStep(makeRun({ status, allowedActions: ['retry', 'discard'] }))).toBeNull();
  });

  it('tells a held run to read the branch and push it yourself', () => {
    const run = makeRun({
      id: 'r1',
      status: 'done',
      error: 'Not published: it changes .github/',
      allowedActions: ['retry', 'discard', 'resolve'],
    });

    expect(nextStep(run)).toEqual({
      hint: 'held: read the branch, then push it yourself',
      commands: [`sandwright discard ${short}`],
    });
  });

  it('brings a conflicting pull request up to date', () => {
    const run = makeRun({
      id: 'r1',
      status: 'incomplete',
      prUrl: 'https://github.com/me/app/pull/84',
      error: 'Not merged: the branch conflicts with origin/main in src/a.ts',
      allowedActions: ['continue', 'discard'],
    });

    expect(nextStep(run)).toEqual({
      hint: 'PR open: conflicts, bring it up to date',
      commands: ['sandwright run --pr 84', `sandwright discard ${short}`],
    });
  });

  it('suggests nothing when the run allows nothing', () => {
    expect(nextStep(makeRun({ status: 'failed', allowedActions: [] }))).toBeNull();
  });
});
