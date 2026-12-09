import type { RunOverlap } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const done = { iterations: 1, commits: 1, completed: true, contextSize: 60_000 };
const run = { task: TASK, checks: ['npm test'], maxIterations: 3, secrets: [], review: false };
const tracking = { trackPass, trackPassEnd, trackReview };
const overlap: RunOverlap = {
  runId: 'run-b',
  other: 'run-a',
  otherLabel: '#12',
  files: ['src/b.ts'],
  later: true,
};

const failThenPass = () =>
  scriptedSession({
    passes: [done, done],
    checks: [
      { exitCode: 1, output: 'FAIL' },
      { exitCode: 0, output: 'ok' },
    ],
  });

describe('runWithChecks, overlapping another run', () => {
  it("names the files and the other run in the next pass's prompt", async () => {
    const session = failThenPass();

    await runWithChecks({ session, run: { ...run, overlaps: async () => [overlap] }, ...tracking });

    expect(session.run.mock.calls[0]?.[0].prompt).not.toContain('src/b.ts');
    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain('`src/b.ts`');
    expect(prompt).toContain('#12');
  });

  it('adds nothing for the earlier run of the pair', async () => {
    const session = failThenPass();

    await runWithChecks({
      session,
      run: { ...run, overlaps: async () => [{ ...overlap, later: false }] },
      ...tracking,
    });

    expect(session.run.mock.calls[1]?.[0].prompt).not.toContain('src/b.ts');
  });
});
