import type { PassStart, TrackPass, TrackPassEnd } from '#/shared';
import { HANDOFF_NOTE } from '#/shared';
import { HANDOFF_CAP } from './handoff-prompt.ts';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackReview } from './scripted-session.ts';

const handoff = {
  iterations: 0,
  commits: 2,
  completed: false,
  handoff: true,
  contextSize: 150_000,
};
const done = { iterations: 1, commits: 1, completed: true, contextSize: 60_000 };
const state = {
  note: 'Done: the parser. Next: the CLI flag.',
  log: 'a1b2c3d feat: parse the limit',
  status: ' M src/cli.ts',
};

const tracking = () => {
  const started = vi.fn<(pass: PassStart) => void>();
  const trackPass: TrackPass = async (pass, work) => {
    started(pass);
    return work();
  };
  const trackPassEnd = vi.fn<TrackPassEnd>(async () => {});
  return { started, trackPass, trackPassEnd, trackReview };
};

const run = { task: TASK, checks: ['npm test'], maxIterations: 3, secrets: [], review: false };

describe('runWithChecks, handing off a full context', () => {
  it('ends the pass as a handoff, and starts a fresh one with the task, the note and the git log', async () => {
    const track = tracking();
    const session = scriptedSession({
      passes: [handoff, done],
      checks: [{ exitCode: 0, output: 'ok' }],
      handoffs: [state],
    });

    const outcome = await runWithChecks({ session, run: { ...run, handoff: true }, ...track });

    expect(outcome).toEqual({ commits: 3, completed: true });
    expect(track.started.mock.calls.map(([pass]) => pass.reason)).toEqual(['first', 'handoff']);
    expect(track.trackPassEnd.mock.calls.map(([end]) => end)).toEqual([
      { ended: 'handoff', contextSize: 150_000, handoff: { note: state.note, failedCheck: null } },
      { ended: 'done', contextSize: 60_000, handoff: { note: '', failedCheck: null } },
    ]);
    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain(TASK);
    expect(prompt).toContain(state.note);
    expect(prompt).toContain(state.log);
    expect(prompt).toContain(state.status);
    expect(prompt).toContain('git status');
  });

  it("doesn't count a handoff against the iterations", async () => {
    const session = scriptedSession({
      passes: [handoff, handoff, done],
      checks: [{ exitCode: 0, output: 'ok' }],
      handoffs: [state, state],
    });

    const outcome = await runWithChecks({
      session,
      run: { ...run, maxIterations: 1, handoff: true },
      ...tracking(),
    });

    expect(outcome.completed).toBe(true);
    expect(session.run.mock.calls.map(([input]) => input.maxIterations)).toEqual([1, 1, 1]);
  });

  it('ends the run as incomplete at the handoff cap', async () => {
    const track = tracking();
    const session = scriptedSession({
      passes: Array.from({ length: HANDOFF_CAP + 1 }, () => handoff),
      checks: [],
      handoffs: Array.from({ length: HANDOFF_CAP }, () => state),
    });

    const outcome = await runWithChecks({ session, run: { ...run, handoff: true }, ...track });

    expect(outcome).toEqual({ commits: 2 * (HANDOFF_CAP + 1), completed: false });
    expect(session.run).toHaveBeenCalledTimes(HANDOFF_CAP + 1);
    expect(track.trackPassEnd).toHaveBeenLastCalledWith(
      expect.objectContaining({ ended: 'handoff', contextSize: 150_000 }),
    );
  });

  it('asks each pass to commit after each step and keep the handoff note', async () => {
    const session = scriptedSession({ passes: [done], checks: [{ exitCode: 0, output: 'ok' }] });

    await runWithChecks({ session, run: { ...run, handoff: true }, ...tracking() });

    const prompt = session.run.mock.calls[0]?.[0].prompt ?? '';
    expect(prompt).toContain('Commit after each step');
    expect(prompt).toContain(HANDOFF_NOTE);
  });

  it('asks for the note, but not a commit after each step, when the limit is off', async () => {
    const session = scriptedSession({ passes: [done], checks: [{ exitCode: 0, output: 'ok' }] });

    await runWithChecks({ session, run, ...tracking() });

    const prompt = session.run.mock.calls[0]?.[0].prompt ?? '';
    expect(prompt).toContain(HANDOFF_NOTE);
    expect(prompt).not.toContain('Commit after each step');
  });
});

describe('runWithChecks, recording why each pass ended', () => {
  it('records a failed check, then done', async () => {
    const track = tracking();
    const session = scriptedSession({
      passes: [done, { ...done, contextSize: undefined }],
      checks: [
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    await runWithChecks({ session, run, ...track });

    expect(track.trackPassEnd.mock.calls.map(([end]) => end)).toEqual([
      {
        ended: 'check-failed',
        contextSize: 60_000,
        handoff: { note: '', failedCheck: { command: 'npm test', output: 'FAIL' } },
      },
      { ended: 'done', contextSize: null, handoff: { note: '', failedCheck: null } },
    ]);
  });

  it("records each pass's cost, and none for a pass that reports none", async () => {
    const track = tracking();
    const session = scriptedSession({
      passes: [{ ...done, costUsd: 0.4 }, done],
      checks: [
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    await runWithChecks({ session, run, ...track });

    const ends = track.trackPassEnd.mock.calls.map(([end]) => end);
    expect(ends[0]).toMatchObject({ costUsd: 0.4 });
    expect(ends[1]).not.toHaveProperty('costUsd');
  });

  it('records a pass that ran out of iterations', async () => {
    const track = tracking();
    const session = scriptedSession({
      passes: [{ iterations: 3, commits: 0, completed: false }],
      checks: [],
    });

    await runWithChecks({ session, run, ...track });

    expect(track.trackPassEnd).toHaveBeenCalledWith(
      expect.objectContaining({ ended: 'out-of-passes', contextSize: null }),
    );
  });
});
