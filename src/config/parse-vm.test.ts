import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('sandbox.vm in the project file', () => {
  it('reads a boolean', () => {
    expect(parseProjectConfig({ sandbox: { vm: true } }).vm).toBe(true);
    expect(parseProjectConfig({ sandbox: { vm: false } }).vm).toBe(false);
  });

  it('sets none when absent', () => {
    expect(parseProjectConfig({ sandbox: { hostPorts: [5432] } })).not.toHaveProperty('vm');
    expect(parseProjectConfig({})).not.toHaveProperty('vm');
  });

  it('refuses always, and anything else that is not a boolean', () => {
    ['always', 1, null].forEach((vm) => {
      expect(() => parseProjectConfig({ sandbox: { vm } })).toThrow('sandbox.vm must be');
    });
  });

  it('keeps the host ports beside it', () => {
    expect(parseProjectConfig({ sandbox: { vm: true, hostPorts: [5432] } })).toMatchObject({
      vm: true,
      hostPorts: [5432],
    });
  });
});

describe('sandbox.vm in the machine file', () => {
  it('reads true, false and always', () => {
    [true, false, 'always'].forEach((vm) => {
      expect(parseMachineConfig({ sandbox: { vm } }).vm).toBe(vm);
    });
  });

  it('sets none when absent', () => {
    expect(parseMachineConfig({ sandbox: 'sandwright' })).not.toHaveProperty('vm');
  });

  it('refuses another value', () => {
    expect(() => parseMachineConfig({ sandbox: { vm: 'yes' } })).toThrow('sandbox.vm must be');
  });
});
