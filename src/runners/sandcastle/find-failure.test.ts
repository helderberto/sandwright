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
      command: 'test',
      exitCode: 1,
      output: 'boom',
    });
    expect(session.exec).toHaveBeenCalledTimes(2);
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
    });
  });

  it('has no result without tests', () => {
    expect(failFirstResult([])).toBeNull();
  });
});
