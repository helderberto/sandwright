import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({ status: 'queued', startedAt: null, finishedAt: null, commits: null });

const run = (ends: readonly (string | undefined)[]) =>
  trackRun(
    { record, save: async () => {}, signal: new AbortController().signal },
    async ({ trackPass, trackPassEnd }) => {
      for (const sessionId of ends) {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({
          ended: 'done',
          contextSize: null,
          ...(sessionId === undefined ? {} : { sessionId }),
        });
      }
      return { commits: 1, completed: false };
    },
  );

describe('trackRun, the agent session', () => {
  it('records the session of the latest pass that ended with one', async () => {
    const tracked = await run(['first-session', 'second-session', undefined]);
    expect(tracked.record.sessionId).toBe('second-session');
  });

  it('keeps it off the pass', async () => {
    const tracked = await run(['first-session']);
    expect(tracked.record.passes[0]).not.toHaveProperty('sessionId');
  });

  it('leaves it null when no pass reported one', async () => {
    expect((await run([undefined])).record.sessionId).toBeNull();
  });
});
