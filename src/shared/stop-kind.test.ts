import { runRecord } from '#/test-support';
import { MACHINE_EXHAUSTED, isMachineError, stopKind } from './stop-kind.ts';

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
    'Test timed out in 5000ms.',
    'Exceeded timeout of 5000 ms for a test.',
    'The agent printed nothing for 600s',
  ])('classes "%s" as machine', (error) => {
    expect(stopped({ error })).toBe('machine');
  });

  it('classes an incomplete run whose failing check timed out as machine', () => {
    const record = runRecord({
      status: 'incomplete',
      handoff: {
        note: '',
        failedCheck: {
          command: 'pnpm test',
          output: 'FAIL src/a.test.ts\nTest timed out in 5000ms.',
        },
      },
    });

    expect(stopKind(record)).toBe('machine');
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

describe('stopKind, a network refusal quoted in the error', () => {
  it('is policy, and never a machine stop to retry', () => {
    const error =
      'The agent exited 255: evil.test is not on the network allowlist. Add "evil.test" to network.allow to allow it.';

    expect(stopped({ error })).toBe('policy');
    expect(isMachineError(error)).toBe(false);
  });
});

describe('stopKind, runs that did not stop short', () => {
  it('is null for a done, running or stopped run', () => {
    expect(stopKind(runRecord({ status: 'done' }))).toBeNull();
    expect(stopKind(runRecord({ status: 'running' }))).toBeNull();
    expect(stopKind(runRecord({ status: 'stopped', error: 'Stopped with Ctrl-C' }))).toBeNull();
  });
});

describe('isMachineError', () => {
  it('is true for a machine error and false for a policy hold or an agent error', () => {
    expect(isMachineError('Setup failed (exit 255) without output.')).toBe(true);
    expect(isMachineError('Not published: it changes .github/ and timed out')).toBe(false);
    expect(isMachineError('Reviewer and author disagree')).toBe(false);
  });
});

describe('stopKind, machine retries exhausted', () => {
  it('classes a machine-looking stop as agent once the watch marked its retries used up', () => {
    const error = `${MACHINE_EXHAUSTED}The agent exited 137: Killed`;

    expect(stopped({ error })).toBe('agent');
  });
});
