import { FLAKY_HOW } from '#/shared';
import { commandFailed, failFirstResult, notFailingFirst } from './find-failure.ts';
import { scriptedSession } from './scripted-session.ts';

describe('commandFailed', () => {
  it('stops at the first check that fails', async () => {
    const session = scriptedSession({
      passes: [],
      checks: [
        { exitCode: 0, output: 'ok' },
        { exitCode: 1, output: 'boom' },
      ],
    });

    await expect(commandFailed({ session, checks: ['lint', 'test', 'build'] })).resolves.toEqual({
      failure: { command: 'test', exitCode: 1, output: 'boom' },
      flaky: [],
    });
    expect(session.exec).toHaveBeenCalledTimes(2);
  });

  it('goes on past a check whose failure is flaky, and keeps the flaky tests', async () => {
    const flaky = [{ file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone }];
    const session = scriptedSession({
      passes: [],
      checks: [
        { exitCode: 1, output: 'FAIL src/a.test.ts' },
        { exitCode: 0, output: 'ok' },
      ],
      flakies: [flaky],
    });

    await expect(commandFailed({ session, checks: ['test', 'lint'] })).resolves.toEqual({
      failure: null,
      flaky,
    });
    expect(session.exec).toHaveBeenCalledTimes(2);
  });

  it('stops at a failure that is the branch, after a flaky one', async () => {
    const flaky = [{ file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone }];
    const session = scriptedSession({
      passes: [],
      checks: [
        { exitCode: 1, output: 'FAIL src/a.test.ts' },
        { exitCode: 1, output: 'lint error' },
      ],
      flakies: [flaky, null],
    });

    const found = await commandFailed({ session, checks: ['test', 'lint'] });

    expect(found.failure?.command).toBe('lint');
    expect(found.flaky).toEqual(flaky);
  });
});

describe('failFirstResult and notFailingFirst', () => {
  it('counts the tests that failed on the default branch', () => {
    const tests = [
      { file: 'a.test.ts', failed: true },
      { file: 'b.test.ts', failed: false },
    ];

    expect(failFirstResult(tests)).toEqual({ failed: 1, total: 2 });
    expect(notFailingFirst({ tests, result: failFirstResult(tests) })).toBeNull();
  });

  it('names the tests when none failed', () => {
    const tests = [{ file: 'a.test.ts', failed: false }];

    expect(notFailingFirst({ tests, result: failFirstResult(tests) })).toEqual({
      command: 'new tests fail without the change',
      passing: ['a.test.ts'],
      unloadable: [],
    });
  });

  it("splits the tests that can't load from those that pass", () => {
    const tests = [
      { file: 'a.test.ts', failed: false },
      { file: 'b.test.ts', failed: false, unloadable: true },
    ];

    expect(notFailingFirst({ tests, result: failFirstResult(tests) })).toEqual({
      command: 'new tests fail without the change',
      passing: ['a.test.ts'],
      unloadable: ['b.test.ts'],
    });
  });

  it('has no result without tests', () => {
    expect(failFirstResult([])).toBeNull();
  });
});
