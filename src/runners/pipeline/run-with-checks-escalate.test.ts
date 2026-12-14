import type { PassStart, TrackPass } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPassEnd, trackReview } from './scripted-session.ts';

const run = {
  task: TASK,
  checks: ['npm test'],
  maxIterations: 9,
  secrets: [],
  review: false,
  agent: 'claude-code',
  model: 'small',
  escalate: [
    { agent: 'claude-code', model: 'mid' },
    { agent: 'codex', model: 'big' },
  ],
} as const;

const pass = { iterations: 1, commits: 1, completed: true };

const failing = { exitCode: 1, output: 'FAIL' };

describe('runWithChecks, escalating', () => {
  it('runs each pass on the next agent and model after a failed pass, and stays on the last', async () => {
    const session = scriptedSession({
      passes: [pass, pass, pass, pass],
      checks: [failing, failing, failing, { exitCode: 0, output: 'ok' }],
    });

    await runWithChecks({
      session,
      run,
      trackPass: (_, work) => work(),
      trackReview,
      trackPassEnd,
    });

    expect(session.run.mock.calls.map(([input]) => [input.agent, input.model])).toEqual([
      ['claude-code', 'small'],
      ['claude-code', 'mid'],
      ['codex', 'big'],
      ['codex', 'big'],
    ]);
  });

  it('records the agent and model of each pass', async () => {
    const tracked = vi.fn<(pass: PassStart) => void>();
    const recording: TrackPass = async (start, work) => {
      tracked(start);
      return work();
    };
    const session = scriptedSession({
      passes: [pass, pass],
      checks: [failing, { exitCode: 0, output: 'ok' }],
    });

    await runWithChecks({ session, run, trackPass: recording, trackReview, trackPassEnd });

    expect(tracked.mock.calls.map(([start]) => [start.agent, start.model])).toEqual([
      ['claude-code', 'small'],
      ['claude-code', 'mid'],
    ]);
  });

  it('keeps the first agent and model when nothing fails', async () => {
    const session = scriptedSession({ passes: [pass], checks: [{ exitCode: 0, output: 'ok' }] });

    await runWithChecks({
      session,
      run,
      trackPass: (_, work) => work(),
      trackReview,
      trackPassEnd,
    });

    expect(session.run.mock.calls.map(([input]) => input.model)).toEqual(['small']);
  });

  it('keeps one agent and model without steps', async () => {
    const session = scriptedSession({
      passes: [pass, pass],
      checks: [failing, { exitCode: 0, output: 'ok' }],
    });

    await runWithChecks({
      session,
      run: { ...run, escalate: [] },
      trackPass: (_, work) => work(),
      trackReview,
      trackPassEnd,
    });

    expect(session.run.mock.calls.map(([input]) => input.model)).toEqual(['small', 'small']);
  });
});
