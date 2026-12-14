import { finishedOutcome } from './finished-outcome.ts';

describe('finishedOutcome', () => {
  const input = {
    job: { repo: '/r', branch: 'b', logPath: '/l.log' },
    signal: new AbortController().signal,
    secrets: {},
  };
  const exec = async () => ({ exitCode: 0, stdout: '', stderr: '' });

  it('adds the hosts the network lock refused', async () => {
    const result = await finishedOutcome({
      ...input,
      outcome: { commits: 1, completed: true },
      session: { exec, network: () => ({ blocked: ['example.com'] }) },
    });

    expect(result.blockedHosts).toEqual(['example.com']);
  });

  it('leaves the outcome as it was when nothing was refused', async () => {
    const outcome = { commits: 1, completed: true };

    expect(await finishedOutcome({ ...input, outcome, session: { exec } })).toEqual(outcome);
  });
});
