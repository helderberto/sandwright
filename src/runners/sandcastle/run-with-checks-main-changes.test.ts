import type { MainChange } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const done = { iterations: 1, commits: 1, completed: true };
const ok = { exitCode: 0, output: 'ok' };
const fail = { exitCode: 1, output: 'FAIL src/a.test.ts' };
const track = { trackPass, trackPassEnd, trackReview };
const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
const change: MainChange = {
  pr: 'https://github.com/me/app/pull/9',
  title: 'Rename load',
  files: ['src/load.ts'],
};

describe('runWithChecks, main moved', () => {
  it('adds the merged pull request and its files to the next prompt', async () => {
    const session = scriptedSession({ passes: [done, done], checks: [fail, ok] });
    const mainChanges = vi.fn().mockResolvedValueOnce([change]).mockResolvedValue([]);

    await runWithChecks({ session, run: { ...run, mainChanges }, ...track });

    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain('Rename load');
    expect(prompt).toContain(change.pr);
    expect(prompt).toContain('`src/load.ts`');
  });

  it('adds nothing when main did not move', async () => {
    const session = scriptedSession({ passes: [done, done], checks: [fail, ok] });

    await runWithChecks({
      session,
      run: { ...run, mainChanges: async () => [] },
      ...track,
    });

    expect(session.run.mock.calls[1]?.[0].prompt).not.toContain('Main moved');
  });

  it('does not add it to the first prompt', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run: { ...run, mainChanges: async () => [change] }, ...track });

    expect(session.run.mock.calls[0]?.[0].prompt).not.toContain('Rename load');
  });
});
