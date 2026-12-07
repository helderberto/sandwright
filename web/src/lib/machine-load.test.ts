import { makeRun } from '@/test-support/make-run';

import { machineLoad, machineLoadText } from './machine-load';

const run = (status: 'running' | 'queued' | 'done', repo: string) =>
  makeRun({ id: `${repo}-${status}`, status, repo });

const acrossProjects = [
  run('running', '/code/a'),
  run('running', '/code/b'),
  run('queued', '/code/a'),
  run('queued', '/code/c'),
  run('done', '/code/b'),
];

describe('machineLoad', () => {
  it('counts active and queued runs across every project against maxAgents', () => {
    expect(machineLoad(acrossProjects, 4)).toEqual({
      active: 2,
      queued: 2,
      maxAgents: 4,
      full: false,
    });
  });

  it('counts across projects without a cap, and is never full', () => {
    expect(machineLoad(acrossProjects, null)).toEqual({
      active: 2,
      queued: 2,
      maxAgents: null,
      full: false,
    });
  });

  it('is full when the active agents reach maxAgents', () => {
    expect(machineLoad(acrossProjects, 2).full).toBe(true);
  });

  it('is full when a queued run waits for the machine cap', () => {
    const waiting = makeRun({ status: 'queued', waitingFor: { reason: 'machine', limit: 3 } });
    expect(machineLoad([waiting], 3).full).toBe(true);
  });

  it('is not full when queued runs wait only for their batch', () => {
    const waiting = makeRun({ status: 'queued', waitingFor: { reason: 'parallel', limit: 2 } });
    expect(machineLoad([run('running', '/code/a'), waiting], 3).full).toBe(false);
  });
});

describe('machineLoadText', () => {
  it('gives the agents active out of maxAgents and the queued count', () => {
    expect(machineLoadText({ active: 2, queued: 1, maxAgents: 4, full: false })).toBe(
      '2 of 4 agents active · 1 queued',
    );
    expect(machineLoadText({ active: 1, queued: 0, maxAgents: 4, full: false })).toBe(
      '1 of 4 agents active · 0 queued',
    );
  });

  it('gives the agents active without a cap', () => {
    expect(machineLoadText({ active: 1, queued: 0, maxAgents: null, full: false })).toBe(
      '1 agent active · 0 queued',
    );
  });
});
