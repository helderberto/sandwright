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
