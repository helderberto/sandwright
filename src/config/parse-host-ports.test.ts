import { BRIDGE_PORT } from '#/sandbox';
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
