import { HANDOFF_NOTE, type Earlier, type Review } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const done = { iterations: 1, commits: 1, completed: true };
const ok = { exitCode: 0, output: 'ok' };
const fail = { exitCode: 1, output: 'FAIL src/a.test.ts' };
const note = '## Done\n\nThe parser.\n\n## Next\n\nThe flag.';
const state = { note, log: 'a1b2c3d feat: parse it', status: '' };
const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 3, problem: 'Off by one' }],
};
const said = (review: Review) => `<review>${JSON.stringify(review)}</review>`;
const track = { trackPass, trackPassEnd, trackReview };
const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };

const promptOf = (session: ReturnType<typeof scriptedSession>, pass: number) =>
  session.run.mock.calls[pass]?.[0].prompt ?? '';

// The note and the From sandwright section, in that order, after the task.
const carriesOn = (prompt: string) => {
  const at = [TASK, '## The handoff note', note, '## From sandwright'].map((text) =>
    prompt.indexOf(text),
  );
  return at.every((index, i) => index >= 0 && (i === 0 || index > (at[i - 1] ?? 0)));
};

describe('runWithChecks, the handoff note', () => {
  it('asks the first pass for the note, with nothing to carry on from', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run, ...track });

    expect(promptOf(session, 0)).toContain(HANDOFF_NOTE);
    expect(promptOf(session, 0)).not.toContain('## From sandwright');
  });

  it('gives the pass after a failed check the note, and the output under From sandwright', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [fail, ok],
      handoffs: [state, state],
    });

    await runWithChecks({ session, run, ...track });

    const prompt = promptOf(session, 1);
    expect(carriesOn(prompt)).toBe(true);
    expect(prompt.slice(prompt.indexOf('## From sandwright'))).toContain('FAIL src/a.test.ts');
  });

  it("gives the pass after a review the note, and the reviewer's findings", async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said({ verdict: 'approve', findings: [] })],
      handoffs: [state, state],
    });

    await runWithChecks({ session, run: { ...run, review: true }, ...track });

    const prompt = promptOf(session, 1);
    expect(carriesOn(prompt)).toBe(true);
    expect(prompt.slice(prompt.indexOf('## From sandwright'))).toContain('Off by one');
  });

  it('gives the pass after a full context the note, the git log and status', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 0, commits: 1, completed: false, handoff: true }, done],
      checks: [ok],
      handoffs: [state, state],
    });

    await runWithChecks({ session, run: { ...run, handoff: true }, ...track });

    const prompt = promptOf(session, 1);
    expect(carriesOn(prompt)).toBe(true);
    expect(prompt).toContain('context filled up');
    expect(prompt).toContain('a1b2c3d feat: parse it');
  });

  it('gives the first pass what the run before it left', async () => {
    const earlier: Earlier = { note, ended: 'budget', failedCheck: null, error: null };
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run: { ...run, earlier }, ...track });

    expect(carriesOn(promptOf(session, 0))).toBe(true);
    expect(promptOf(session, 0)).toContain('time budget ran out');
  });

  it("gives a continued run's first pass the reason and the last findings", async () => {
    const earlier: Earlier = { note, ended: 'review-not-passed', failedCheck: null, error: null };
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({
      session,
      run: { ...run, earlier, findings: CHANGES.findings },
      ...track,
    });

    const prompt = promptOf(session, 0);
    expect(carriesOn(prompt)).toBe(true);
    expect(prompt).toContain('reviewer still asking for changes');
    expect(prompt).toContain('Off by one');
  });

  it('records the note each pass leaves', async () => {
    const tracked = vi.fn(trackPassEnd);
    const session = scriptedSession({ passes: [done], checks: [ok], handoffs: [state] });

    await runWithChecks({ session, run, ...track, trackPassEnd: tracked });

    expect(tracked).toHaveBeenCalledWith(
      expect.objectContaining({ handoff: { note, failedCheck: null } }),
    );
  });
});

describe('runWithChecks, keeping the note off the default branch', () => {
  it('drops the note once the checks pass', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    await runWithChecks({ session, run, ...track });

    expect(session.dropNote).toHaveBeenCalledOnce();
  });

  it('drops the note once the reviewer approves, not before', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said({ verdict: 'approve', findings: [] })],
    });

    await runWithChecks({ session, run: { ...run, review: true }, ...track });

    expect(session.dropNote).toHaveBeenCalledOnce();
    expect(session.dropNote.mock.invocationCallOrder[0]).toBeGreaterThan(
      session.review.mock.invocationCallOrder[1] ?? Infinity,
    );
  });

  it('drops the note when the review ends as a question, since the run continues from its record', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said(CHANGES)],
    });

    const outcome = await runWithChecks({ session, run: { ...run, review: true }, ...track });

    expect(outcome).toMatchObject({
      completed: false,
      blocked: expect.stringContaining('disagree'),
    });
    expect(session.dropNote).toHaveBeenCalledOnce();
  });

  it('keeps the note on a run that is not done, for the next agent', async () => {
    const session = scriptedSession({ passes: [done], checks: [fail] });

    await runWithChecks({ session, run: { ...run, maxIterations: 1 }, ...track });

    expect(session.dropNote).not.toHaveBeenCalled();
  });
});
