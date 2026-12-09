import type { Job } from '#/shared';
import { hostLogLine, networkOf } from './network-of.ts';

const agent = { networkHosts: ['api.anthropic.com'] };
const jobWith = (network: Job['network']) => ({ network }) as Job;

describe('networkOf', () => {
  it('enforces the agent API alone by default', () => {
    expect(networkOf({ job: jobWith(undefined), agent })).toEqual({
      mode: 'enforce',
      allow: ['api.anthropic.com'],
    });
  });

  it('adds the configured hosts once and takes the configured mode', () => {
    const job = jobWith({ allow: ['registry.npmjs.org', 'api.anthropic.com'], mode: 'observe' });

    expect(networkOf({ job, agent })).toEqual({
      mode: 'observe',
      allow: ['api.anthropic.com', 'registry.npmjs.org'],
    });
  });
});

describe('hostLogLine', () => {
  it('names a blocked host and the line to add', () => {
    expect(hostLogLine({ event: { host: 'a.com', blocked: true }, mode: 'enforce' })).toBe(
      'sandwright: blocked host a.com. To allow it, add "a.com" to network.allow.\n',
    );
  });

  it('logs a reached host in observe mode only', () => {
    const event = { host: 'a.com', blocked: false };

    expect(hostLogLine({ event, mode: 'observe' })).toBe('sandwright: reached host a.com\n');
    expect(hostLogLine({ event, mode: 'enforce' })).toBeNull();
  });
});
