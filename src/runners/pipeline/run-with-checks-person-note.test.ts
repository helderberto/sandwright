import type { Earlier } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const done = { iterations: 1, commits: 1, completed: true };
const ok = { exitCode: 0, output: 'ok' };
const fail = { exitCode: 1, output: 'FAIL src/a.test.ts' };
const track = { trackPass, trackPassEnd, trackReview };
const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
const note = { text: 'The fixture is stale.', addedAt: '2026-12-05T11:00:00.000Z' };
const HEADING = '## A note from the person running sandwright';

const promptOf = (session: ReturnType<typeof scriptedSession>, pass: number) =>
  session.run.mock.calls[pass]?.[0].prompt ?? '';

const inOrder = (prompt: string, texts: readonly string[]) => {
  const at = texts.map((text) => prompt.indexOf(text));
  return at.every((index, i) => index >= 0 && (i === 0 || index > (at[i - 1] ?? 0)));
};

describe('runWithChecks, the note from sandwright continue', () => {
  it('gives the first pass the note, after the task and before the checks', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run: { ...run, note }, ...track });

    expect(inOrder(promptOf(session, 0), [TASK, HEADING, note.text, '## Checks'])).toBe(true);
  });

  it('gives it after the task when the pass carries on from the last run too', async () => {
    const earlier: Earlier = {
      note: 'Next: the flag.',
      ended: 'stopped',
      failedCheck: null,
      error: null,
    };
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run: { ...run, note, earlier }, ...track });

    expect(
      inOrder(promptOf(session, 0), [TASK, note.text, '## The handoff note', 'Next: the flag.']),
    ).toBe(true);
  });

  it('gives only the next pass the note', async () => {
    const session = scriptedSession({ passes: [done, done], checks: [fail, ok] });

    await runWithChecks({ session, run: { ...run, note }, ...track });

    expect(promptOf(session, 1)).not.toContain(HEADING);
  });

  it('gives no note section without a note', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run, ...track });

    expect(promptOf(session, 0)).not.toContain(HEADING);
  });
});
