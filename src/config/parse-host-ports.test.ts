import { BRIDGE_PORT } from '#/sandbox';
import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('sandbox.hostPorts', () => {
  it('reads the host ports a run may reach', () => {
    expect(parseProjectConfig({ sandbox: { hostPorts: [5432, 6379] } }).hostPorts).toEqual([
      5432, 6379,
    ]);
  });

  it('sets none when sandbox is absent', () => {
    expect(parseProjectConfig({})).not.toHaveProperty('hostPorts');
  });

  it('refuses a host port that is not an integer from 1 to 65535', () => {
    [0, 65536, 1.5, '5432', null].forEach((port) => {
      expect(() => parseProjectConfig({ sandbox: { hostPorts: [port] } })).toThrow(
        'sandbox.hostPorts[0]',
      );
    });
  });

  it('refuses the proxy bridge port', () => {
    expect(() => parseProjectConfig({ sandbox: { hostPorts: [BRIDGE_PORT] } })).toThrow(
      `${BRIDGE_PORT} is the sandbox's proxy bridge`,
    );
  });

  it('refuses a list that is not a list, and other sandbox keys', () => {
    expect(() => parseProjectConfig({ sandbox: { hostPorts: 5432 } })).toThrow(
      'sandbox.hostPorts must be a list',
    );
    expect(() => parseProjectConfig({ sandbox: { other: 1 } })).toThrow('other');
  });
});

describe('sandbox.iokit beside the other sandbox keys', () => {
  it('reads the project and machine class names', () => {
    expect(
      parseProjectConfig({ sandbox: { hostPorts: [5432], iokit: ['RootDomainUserClient'] } })
        .settings,
    ).toEqual({ 'sandbox.iokit': ['RootDomainUserClient'] });
    expect(
      parseMachineConfig({ sandbox: { kind: 'sandwright', iokit: ['RootDomainUserClient'] } })
        .settings,
    ).toEqual({ 'sandbox.iokit': ['RootDomainUserClient'] });
  });
});

describe('sandbox.mach beside the other sandbox keys', () => {
  it('reads the project settings and host ports together', () => {
    const config = parseProjectConfig({
      sandbox: { hostPorts: [5432], mach: { lookup: ['com.apple.FSEvents'] } },
    });

    expect(config.hostPorts).toEqual([5432]);
    expect(config.settings).toEqual({ 'sandbox.mach.lookup': ['com.apple.FSEvents'] });
  });

  it('reads the machine settings beside its sandbox kind', () => {
    const config = parseMachineConfig({
      sandbox: { kind: 'sandwright', mach: { register: ['org.a.*'] } },
    });

    expect(config.settings).toEqual({ 'sandbox.mach.register': ['org.a.*'] });
  });

  it('keeps a machine sandbox that is only a name', () => {
    expect(() => parseMachineConfig({ sandbox: 'sandwright' })).not.toThrow();
  });
});
