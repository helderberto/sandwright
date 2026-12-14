import { runRecord } from '#/test-support';
import { MACHINE_EXHAUSTED, stopKind } from './stop-kind.ts';

const stopped = (overrides: Parameters<typeof runRecord>[0]) =>
  stopKind(runRecord({ status: 'failed', ...overrides }));

describe('stopKind, machine stops', () => {
  it.each([
    'Setup failed (exit 255) without output.',
    'The agent exited 255: ssh: connect to host 127.0.0.1 port 60022: Connection refused',
    'Setup failed (exit 137): Killed',
    'The agent exited 137: ',
    'sandwright: killed for passing its memory limit, 4096M',
    'the VM "sandwright" is not running (Stopped)',
    'can\'t reach the VM "sandwright" over ssh: Connection refused',
    'The agent printed nothing for 600s',
  ])('classes "%s" as machine', (error) => {
    expect(stopped({ error })).toBe('machine');
  });

  it('classes a stop that only quotes a machine sign as agent', () => {
    expect(stopped({ error: 'Reviewer said the request timed out, then exit 137' })).toBe('agent');
  });
});

describe('stopKind, agent and policy stops', () => {
  it('classes a blocked run, where the agent asks something, as agent', () => {
    expect(stopped({ status: 'blocked', error: 'Needs the staging API key' })).toBe('agent');
  });

  it('classes a failed run with no machine sign as agent', () => {
    expect(stopped({ error: 'Reviewer and author disagree on the retry count' })).toBe('agent');
  });

  it('classes a hold on a guarded path as policy', () => {
    const held = runRecord({
      status: 'done',
      error: 'Not published: it changes .github/workflows/ci.yml: review the branch',
    });

    expect(stopKind(held)).toBe('policy');
  });

  it('classes a proposal for a guarded path as policy', () => {
    expect(stopped({ status: 'blocked', proposal: 'edit .github/ci.yml' })).toBe('policy');
  });

  it('classes a host the allowlist refused as policy, never as machine', () => {
    expect(
      stopped({ error: 'The agent exited 255: connection refused', blockedHosts: ['evil.test'] }),
    ).toBe('policy');
  });
});

describe('stopKind, text an agent or a check wrote', () => {
  it('classes a blocked agent question that mentions a timeout as agent', () => {
    expect(
      stopped({
        status: 'blocked',
        error: 'The login test timed out. Which account should I use?',
      }),
    ).toBe('agent');
  });

  it('classes a blocked run as agent even when its error carries a machine sign', () => {
    expect(stopped({ status: 'blocked', error: 'The agent exited 137: please advise' })).toBe(
      'agent',
    );
  });

  it('classes an incomplete run whose failing check timed out or exited 137 as agent', () => {
    const incomplete = (output: string) =>
      runRecord({
        status: 'incomplete',
        handoff: { note: '', failedCheck: { command: 'pnpm test', output } },
      });

    expect(stopKind(incomplete('FAIL src/a.test.ts\nTest timed out in 5000ms.'))).toBe('agent');
    expect(stopKind(incomplete('make: *** [test] Error 1\nexit 137'))).toBe('agent');
  });
});

describe('stopKind, a network refusal quoted in the error', () => {
  it('is policy, and never a machine stop to retry', () => {
    const error =
      'The agent exited 255: evil.test is not on the network allowlist. Add "evil.test" to network.allow to allow it.';

    expect(stopped({ error })).toBe('policy');
  });

  it('is policy when the error says ETIMEDOUT and the lock refused a host', () => {
    const error = 'The agent exited 255: connect ETIMEDOUT evil.test:443';

    expect(stopped({ error, blockedHosts: ['evil.test'] })).toBe('policy');
    expect(stopped({ error: 'connect ETIMEDOUT evil.test:443' })).toBe('agent');
  });
});

describe('stopKind, runs that did not stop short', () => {
  it('is null for a done, running or stopped run', () => {
    expect(stopKind(runRecord({ status: 'done' }))).toBeNull();
    expect(stopKind(runRecord({ status: 'running' }))).toBeNull();
    expect(stopKind(runRecord({ status: 'stopped', error: 'Stopped with Ctrl-C' }))).toBeNull();
  });
});

describe('stopKind, machine retries exhausted', () => {
  it('classes a machine-looking stop as agent once the watch marked its retries used up', () => {
    const error = `${MACHINE_EXHAUSTED}The agent exited 137: Killed`;

    expect(stopped({ error })).toBe('agent');
  });
});

describe('stopKind, risk tiers', () => {
  it('classes a pull request left open for a person as policy', () => {
    expect(
      stopped({
        status: 'incomplete',
        error: 'Not merged: Waiting for a human: src/auth/a.ts matches the review path src/auth/**',
      }),
    ).toBe('policy');
  });
});

describe('stopKind, main is red', () => {
  it('classes a failed run whose check fails on the base commit too as machine', () => {
    expect(stopped({ error: 'Main is red: pnpm test' })).toBe('machine');
  });

  it('classes it as agent once the watch used up its retries', () => {
    expect(stopped({ error: `${MACHINE_EXHAUSTED}Main is red: pnpm test` })).toBe('agent');
  });

  it('classes a blocked agent question that starts the same way as agent', () => {
    expect(stopped({ status: 'blocked', error: 'Main is red: pnpm test. Skip it?' })).toBe('agent');
  });
});
