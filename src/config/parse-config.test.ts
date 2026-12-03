import { parseMachineConfig, parseProjectConfig } from './parse-config.js';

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

  it('treats a missing file as empty', () => {
    expect(parseMachineConfig(undefined)).toEqual({ defaults: {} });
  });

  it('reads the sandbox to use', () => {
    expect(parseMachineConfig({ sandbox: 'bwrap' })).toEqual({ defaults: { sandbox: 'bwrap' } });
  });

  it('rejects a sandbox it does not know', () => {
    expect(() => parseMachineConfig({ sandbox: 'docker' })).toThrow(
      'config.json: sandbox must be one of seatbelt, bwrap',
    );
  });

  it('reads a budget of "none" as no time limit', () => {
    expect(parseMachineConfig({ defaults: { budget: 'none' } })).toEqual({
      defaults: { budgetMs: null },
    });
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

describe('parseProjectConfig', () => {
  it('reads setup commands and run defaults', () => {
    const raw = { setup: ['npm ci'], defaults: { parallel: 1 } };

    expect(parseProjectConfig(raw)).toEqual({ setup: ['npm ci'], defaults: { parallel: 1 } });
  });

  it('treats a missing file as empty', () => {
    expect(parseProjectConfig(undefined)).toEqual({ setup: [], defaults: {} });
  });

  it.each(['env', 'mounts', 'token', 'GH_TOKEN', 'apiKey', 'secret'])(
    'refuses the access-widening key %s',
    (key) => {
      expect(() => parseProjectConfig({ [key]: 'x' })).toThrow(
        `.sandwright/config.json must not hold secrets, env or mounts: "${key}"`,
      );
    },
  );

  it('refuses a value that looks like a token', () => {
    expect(() => parseProjectConfig({ setup: ['echo sk-ant-abc123'] })).toThrow(
      'looks like a token',
    );
  });

  it('does not let a project choose the sandbox', () => {
    expect(() => parseProjectConfig({ sandbox: 'bwrap' })).toThrow(
      '.sandwright/config.json: unknown key "sandbox"',
    );
  });

  it('does not let a project choose the skills folder', () => {
    expect(() => parseProjectConfig({ skillsDir: '/tmp/evil' })).toThrow(
      '.sandwright/config.json: unknown key "skillsDir"',
    );
  });
});
