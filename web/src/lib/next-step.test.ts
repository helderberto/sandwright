import { shortRunId } from '#/shared';

import { makeRun } from '@/test-support/make-run';

import { nextStep } from './next-step';

const UNFINISHED = ['continue', 'retry', 'discard'] as const;
const short = shortRunId('r1');

describe('nextStep', () => {
  it('retries a run that failed, as infra to fix first', () => {
    expect(nextStep(makeRun({ id: 'r1', status: 'failed', allowedActions: UNFINISHED }))).toEqual({
      hint: 'infra: fix the cause, then retry',
      commands: [`sandwright retry ${short}`, `sandwright discard ${short}`],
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

  it('suggests nothing when the run allows nothing', () => {
    expect(nextStep(makeRun({ status: 'failed', allowedActions: [] }))).toBeNull();
  });
});
