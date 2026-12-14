import { explainError } from './explain-error.ts';
import { PLAN_WAIT_REASON } from './plan-wait.ts';

describe('a plan waiting for approval', () => {
  it('reads as the Needs you reason, with how to approve', () => {
    const cause = explainError({ error: 'Plan for approval: 1. Do x' });

    expect(cause.title).toBe(PLAN_WAIT_REASON);
    expect(cause.explanation).toContain('+1, heart, hooray or rocket reaction');
    expect(cause.explanation).toContain('plan-ok label');
    expect(cause.step).toBe('resolve');
  });
});

describe('explainError', () => {
  it('reads an idle agent in minutes, and says what to try', () => {
    const cause = explainError({
      error:
        'Agent idle for 1800 seconds — no output received. Increase the idleTimeoutSeconds option to allow longer silences.',
    });

    expect(cause).toMatchObject({
      title: 'The agent went quiet for 30 minutes',
      action: 'Retry it; if the task needs long silent steps, raise idleTimeoutSeconds',
    });
    expect(cause.explanation).not.toContain('idleTimeoutSeconds');
  });

  it('continues a run that never started because the base branch fails its checks', () => {
    const cause = explainError({
      error:
        "`pnpm test` fails on the base branch main, so the run didn't start. Fix it on the base branch, or continue with --skip-preflight. Preflight log: /logs/preflight.log",
    });

    expect(cause).toMatchObject({
      title: '`pnpm test` fails on the base branch main',
      step: 'continue',
    });
  });

  it("names the budget's length and where it was set", () => {
    const cause = explainError({
      error: 'Budget exceeded',
      budget: { ms: 2 * 60 * 60 * 1000, source: 'project' },
    });

    expect(cause).toMatchObject({
      title: "The batch's time budget (2h, from the project config) ran out",
      action: 'Continue, to pick up from its branch',
    });
    expect(cause.explanation).toContain('not your Claude plan');
  });

  it.each([
    [{ ms: 90 * 60 * 1000, source: 'flag' }, '1h 30m, from --budget'],
    [{ ms: 45 * 60 * 1000, source: 'machine' }, '45m, from the machine config'],
  ] as const)('reads the budget %o as %s', (budget, text) => {
    expect(explainError({ error: 'Budget exceeded', budget }).title).toContain(`(${text})`);
  });

  it('still explains a budget whose length the record lacks', () => {
    expect(explainError({ error: 'Budget exceeded' }).title).toBe(
      "The batch's time budget ran out",
    );
  });

  it.each(['Stopped with sandwright stop', 'Stopped with Ctrl-C'])(
    'reads "%s" as yours',
    (error) => {
      expect(explainError({ error })).toMatchObject({
        title: 'You stopped it',
        action: 'Continue, or discard',
      });
    },
  );

  it.each([
    'Not published: it changes .github/workflows/ci.yml: review the branch, then push it yourself',
    'Not published: it adds what looks like a secret to src/a.ts: review the branch, then push it yourself',
    'Not published: it changes vitest.config.ts, which defines the checks: review the branch, then push it yourself',
    'Not published: it changes the test script, which a check runs: review the branch, then push it yourself',
  ])('holds "%s" for review', (error) => {
    expect(explainError({ error })).toMatchObject({
      title: 'Held for your review',
      action: 'Read the branch, then push it yourself',
    });
  });

  it('says a pull request on a review path waits for a person, with the path', () => {
    expect(
      explainError({
        error:
          'Not merged: Waiting for a human: src/auth/a.ts matches the review path src/auth/** in .sandwright/policy.json',
      }),
    ).toMatchObject({
      title: 'Waiting for a human',
      explanation: expect.stringContaining('src/auth/a.ts'),
      step: 'resolve',
    });
  });

  it('holds a run whose reviewer approved a proposal for a guarded path', () => {
    expect(
      explainError({
        error:
          'Not published: it proposes a change to a guarded path: apply the proposal to the branch, then push it yourself',
      }),
    ).toMatchObject({
      title: 'Held for your review',
      action: 'Apply its proposal to the branch, then push it yourself',
    });
  });

  it('sends a run the reviewer never approved to its findings', () => {
    expect(explainError({ error: 'Review not passed' })).toMatchObject({
      title: 'Review not passed',
      action: 'Read its findings, then continue or discard it',
    });
  });

  it('turns a review that did not converge into one decision', () => {
    expect(
      explainError({ error: 'Reviewer and author disagree. Reviewer says: - x' }),
    ).toMatchObject({
      title: 'Reviewer and author disagree',
      action: 'Answer with one tap, or a short note',
      step: 'continue',
    });
  });

  it('suggests adopting a conflicting pull request', () => {
    expect(
      explainError({
        error: "not merged: it doesn't merge cleanly into main: CONFLICT (content)",
        prUrl: 'https://github.com/me/app/pull/42',
      }),
    ).toMatchObject({
      title: 'Its pull request conflicts with main',
      action: 'sandwright run --pr 42',
    });
  });

  it('names the branch a conflict is with', () => {
    expect(
      explainError({ error: "it doesn't merge cleanly into develop: CONFLICT" }),
    ).toMatchObject({
      title: 'Its pull request conflicts with develop',
      action: 'sandwright run --pr <number>',
    });
  });

  it('names what kept a pull request from catching up with the default branch', () => {
    expect(
      explainError({ error: "Couldn't catch up with main: conflicts in src/a.ts, README.md" }),
    ).toMatchObject({
      title: "Couldn't catch up with main",
      explanation: 'Its pull request still had conflicts in src/a.ts, README.md.',
      action: 'Fix its branch yourself, or continue it',
    });
  });

  it('sends setup errors to doctor', () => {
    expect(explainError({ error: 'bwrap: setting up uid map: Permission denied' })).toMatchObject({
      title: 'Setup problem',
      action: 'Run `sandwright doctor`',
    });
  });

  it.each([
    ['Agent idle for 1800 seconds', 'retry'],
    ['Budget exceeded', 'continue'],
    ['Stopped with Ctrl-C', 'continue'],
    ['Not published: it changes .github/workflows/ci.yml', 'resolve'],
    ['Not published: it proposes a change to a guarded path', 'resolve'],
    ['Review not passed', 'continue'],
    ["it doesn't merge cleanly into main: CONFLICT", 'resolve'],
    ["Couldn't catch up with main: conflicts", 'continue'],
    ['bwrap: setting up uid map: Permission denied', 'retry'],
    ['Something odd', 'retry'],
  ] as const)('recommends one run action for "%s": %s', (error, step) => {
    expect(explainError({ error }).step).toBe(step);
  });

  it('falls back to the raw error and a retry', () => {
    expect(explainError({ error: 'Something odd' })).toEqual({
      title: 'Something odd',
      explanation: null,
      action: 'Retry',
      step: 'retry',
    });
  });
});

describe('explainError, machine retries exhausted', () => {
  it('shows the reason and offers a retry', () => {
    const error = 'Keeps failing on the machine though doctor passes: The agent exited 137: Killed';

    expect(explainError({ error })).toMatchObject({ title: error, action: 'Retry', step: 'retry' });
  });
});
