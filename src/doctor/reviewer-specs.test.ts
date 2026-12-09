import { claudeCode, codex, type Agent } from '#/agents';
import type { RunDefaults } from '#/shared';
import { reviewerSpecs } from './reviewer-specs.ts';
import type { DoctorDeps, DoctorFacts } from './types.ts';

const deps = { readEnvFile: () => ({}), fileMode: async () => null, readText: async () => null };
const facts = {
  hostEnv: {},
  paths: { home: '/home/me', envFile: '/home/me/.config/sandwright/env' },
  repo: null,
  now: new Date('2026-12-07T15:00:00.000Z'),
};

const specs = (input: { agent: Agent; defaults: Partial<RunDefaults> }) =>
  reviewerSpecs({
    ...input,
    deps: deps as unknown as DoctorDeps,
    facts: facts as unknown as DoctorFacts,
  });

describe('reviewerSpecs', () => {
  it("adds the reviewer's CLI and login checks when it differs from the run's agent", async () => {
    const found = specs({ agent: claudeCode, defaults: { reviewAgent: 'codex' } });

    expect(found.map(({ id }) => id)).toEqual(['review-codex', 'review-login']);
    expect(await found[1]?.run()).toMatchObject({ status: 'fail', label: 'Reviewer login' });
  });

  it("adds none when the reviewer is the run's own agent", () => {
    expect(specs({ agent: codex, defaults: { reviewAgent: 'codex' } })).toEqual([]);
    expect(specs({ agent: claudeCode, defaults: {} })).toEqual([]);
  });

  it('adds none when review is off', () => {
    const defaults = { reviewAgent: 'codex', review: false } as const;

    expect(specs({ agent: claudeCode, defaults })).toEqual([]);
  });
});
