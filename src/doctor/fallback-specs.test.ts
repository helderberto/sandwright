import { claudeCode, codex, type Agent } from '#/agents';
import type { RunDefaults } from '#/shared';
import { fallbackSpecs } from './fallback-specs.ts';
import type { DoctorDeps, DoctorFacts } from './types.ts';

const deps = { readEnvFile: () => ({}), fileMode: async () => null, readText: async () => null };
const facts = {
  hostEnv: {},
  paths: { home: '/home/me', envFile: '/home/me/.config/sandwright/env' },
  repo: null,
  now: new Date('2026-12-07T15:00:00.000Z'),
};

const specs = (input: { agent: Agent; defaults: Partial<RunDefaults> }) =>
  fallbackSpecs({
    ...input,
    // Only the login check's reads: the rest of doctor's deps and facts go unused.
    deps: deps as unknown as DoctorDeps,
    facts: facts as unknown as DoctorFacts,
  });

describe('fallbackSpecs', () => {
  it("checks each fallback agent's login, warning when it has none", async () => {
    const found = specs({ agent: claudeCode, defaults: { agents: ['claude-code', 'codex'] } });

    expect(found.map(({ id }) => id)).toEqual(['fallback-login-codex']);
    expect(await found[0]?.run()).toMatchObject({
      status: 'warn',
      label: 'Fallback codex login',
      detail: expect.stringContaining('the fallback chain skips codex:'),
    });
  });

  it("adds none without a chain, or for the run's own agent", () => {
    expect(specs({ agent: claudeCode, defaults: {} })).toEqual([]);
    expect(specs({ agent: codex, defaults: { agents: ['codex'] } })).toEqual([]);
  });
});
