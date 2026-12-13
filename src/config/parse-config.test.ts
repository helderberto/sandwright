import { BRIDGE_PORT } from '#/sandbox';
import { parseMachineConfig } from './parse-config.ts';

describe('parseMachineConfig', () => {
  it('reads the skills folder and run defaults', () => {
    const raw = {
      skillsDir: '/me/agent-skills',
      defaults: { parallel: 3, budget: '2h', iterations: 5, model: 'm' },
    };

    expect(parseMachineConfig(raw)).toEqual({
      skillsDir: '/me/agent-skills',
      defaults: { parallel: 3, budgetMs: 2 * 60 * 60 * 1000, maxIterations: 5, model: 'm' },
    });
  });

  it('reads the watched projects, each with its own budget and parallel runs', () => {
    expect(
      parseMachineConfig({
        projects: [{ repo: '~/app', dailyBudget: '6h', parallel: 2 }, { repo: '/me/api' }],
      }),
    ).toEqual({
      projects: [
        { repo: '~/app', dailyBudgetMs: 6 * 60 * 60 * 1000, parallel: 2 },
        { repo: '/me/api', dailyBudgetMs: null, parallel: null },
      ],
      defaults: {},
    });
  });

  it('refuses a project without a repo', () => {
    expect(() => parseMachineConfig({ projects: [{ parallel: 2 }] })).toThrow(
      'config.json: projects[0].repo must be a non-empty string',
    );
  });

  it('refuses projects that are not a list, and unknown project keys', () => {
    expect(() => parseMachineConfig({ projects: {} })).toThrow(
      'config.json: projects must be a list',
    );
    expect(() => parseMachineConfig({ projects: [{ repo: '/a', budget: '1h' }] })).toThrow(
      'config.json: unknown key "budget"',
    );
  });

  it('treats a missing file as empty', () => {
    expect(parseMachineConfig(undefined)).toEqual({ defaults: {} });
  });

  it('reads the sandbox to use', () => {
    expect(parseMachineConfig({ sandbox: 'sandwright' })).toEqual({
      defaults: { sandbox: 'sandwright' },
    });
  });

  it('reads the host ports a project may open, from sandbox.hostPorts', () => {
    expect(parseMachineConfig({ sandbox: { hostPorts: [5432] } })).toEqual({
      defaults: {},
      hostPorts: [5432],
    });
    expect(parseMachineConfig({ sandbox: { kind: 'sandwright', hostPorts: [5432] } })).toEqual({
      defaults: { sandbox: 'sandwright' },
      hostPorts: [5432],
    });
  });

  it('refuses a bad host port, the bridge port and unknown sandbox keys in the machine file', () => {
    expect(() => parseMachineConfig({ sandbox: { hostPorts: [0] } })).toThrow(
      'config.json: sandbox.hostPorts[0]',
    );
    expect(() => parseMachineConfig({ sandbox: { hostPorts: [BRIDGE_PORT] } })).toThrow(
      'proxy bridge',
    );
    expect(() => parseMachineConfig({ sandbox: { other: 1 } })).toThrow('other');
  });

  it('rejects a sandbox it does not know', () => {
    expect(() => parseMachineConfig({ sandbox: 'docker' })).toThrow(
      'config.json: sandbox must be sandwright, its own and only sandbox',
    );
  });

  it.each(['seatbelt', 'bwrap', 'sandcastle'])(
    'tells a config that still names the removed sandbox %s to drop it',
    (name) => {
      expect(() => parseMachineConfig({ sandbox: name })).toThrow(
        `config.json: sandbox "${name}" is a removed sandbox: delete the setting, since sandwright's own sandbox is the only one`,
      );
    },
  );

  it('reads a budget of "none" as no time limit', () => {
    expect(parseMachineConfig({ defaults: { budget: 'none' } })).toEqual({
      defaults: { budgetMs: null },
    });
  });

  it('reads whether to keep the machine awake', () => {
    expect(parseMachineConfig({ keepAwake: false })).toEqual({ keepAwake: false, defaults: {} });
  });

  it('rejects a keepAwake that is not true or false', () => {
    expect(() => parseMachineConfig({ keepAwake: 'no' })).toThrow(
      'config.json: keepAwake must be true or false',
    );
  });

  it('reads whether to merge finished runs', () => {
    expect(parseMachineConfig({ defaults: { merge: true } })).toMatchObject({
      defaults: { merge: true },
    });
  });

  it('rejects a merge that is not true or false', () => {
    expect(() => parseMachineConfig({ defaults: { merge: 'yes' } })).toThrow(
      'config.json: defaults.merge must be true or false',
    );
  });

  it("reads whether to review runs, and the reviewer's model", () => {
    expect(
      parseMachineConfig({ defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } }),
    ).toMatchObject({ defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } });
  });

  it('rejects a review that is not true or false', () => {
    expect(() => parseMachineConfig({ defaults: { review: 'yes' } })).toThrow(
      'config.json: defaults.review must be true or false',
    );
  });

  it('reads the agent that reviews', () => {
    expect(parseMachineConfig({ defaults: { reviewAgent: 'codex' } })).toMatchObject({
      defaults: { reviewAgent: 'codex' },
    });
  });

  it('rejects a reviewAgent it does not support', () => {
    expect(() => parseMachineConfig({ defaults: { reviewAgent: 'gemini' } })).toThrow(
      'config.json: defaults.reviewAgent must be one of claude-code, codex, opencode',
    );
  });

  it('rejects an empty reviewModel', () => {
    expect(() => parseMachineConfig({ defaults: { reviewModel: '' } })).toThrow(
      'config.json: defaults.reviewModel must be a non-empty string',
    );
  });

  it('reads the most agents to run at once on this machine', () => {
    expect(parseMachineConfig({ maxAgents: 3 })).toEqual({ maxAgents: 3, defaults: {} });
  });

  it('reads the machine name', () => {
    expect(parseMachineConfig({ machineName: 'laptop' })).toEqual({
      machineName: 'laptop',
      defaults: {},
    });
  });

  it('reads the dashboard theme', () => {
    expect(parseMachineConfig({ dashboard: { theme: 'dracula' } })).toEqual({
      dashboard: { theme: 'dracula' },
      defaults: {},
    });
  });

  it.each(['workshop', 'perimeter'])('reads the retired %s theme as sand', (theme) => {
    expect(parseMachineConfig({ dashboard: { theme } })).toEqual({
      dashboard: { theme: 'sand' },
      defaults: {},
    });
  });

  it('rejects a dashboard theme it does not know', () => {
    expect(() => parseMachineConfig({ dashboard: { theme: 'sepia' } })).toThrow(
      'config.json: dashboard.theme must be one of sand, graphite',
    );
  });

  it('rejects an unknown dashboard key', () => {
    expect(() => parseMachineConfig({ dashboard: { colour: 'red' } })).toThrow(
      'config.json: unknown key "colour"',
    );
  });

  it('rejects an empty machine name', () => {
    expect(() => parseMachineConfig({ machineName: '' })).toThrow(
      'config.json: machineName must be a non-empty string',
    );
  });

  it.each([0, -1, 1.5, '2'])('rejects a maxAgents of %s', (maxAgents) => {
    expect(() => parseMachineConfig({ maxAgents })).toThrow(
      'config.json: maxAgents must be a whole number of 1 or more',
    );
  });

  it('reads the check limits', () => {
    expect(parseMachineConfig({ maxChecks: 2, maxLoad: 4.5, checkWorkers: 3 })).toEqual({
      maxChecks: 2,
      maxLoad: 4.5,
      checkWorkers: 3,
      defaults: {},
    });
  });

  it.each(['maxChecks', 'checkWorkers'])('rejects a %s that is not a whole number', (key) => {
    expect(() => parseMachineConfig({ [key]: 1.5 })).toThrow(
      `config.json: ${key} must be a whole number of 1 or more`,
    );
  });

  it.each([0, -1, '2'])('rejects a maxLoad of %s', (maxLoad) => {
    expect(() => parseMachineConfig({ maxLoad })).toThrow(
      'config.json: maxLoad must be a number above 0',
    );
  });

  it('rejects unknown keys with the file name', () => {
    expect(() => parseMachineConfig({ paralel: 2 })).toThrow('config.json: unknown key "paralel"');
  });

  it('rejects a value of the wrong type', () => {
    expect(() => parseMachineConfig({ defaults: { parallel: '3' } })).toThrow(
      'config.json: defaults.parallel',
    );
  });
});
