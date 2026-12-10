import { runRecord } from '#/test-support';
import { failureCause } from './failure-cause.ts';

const failedOn = (output: string) =>
  runRecord({
    status: 'incomplete',
    handoff: { note: '', failedCheck: { command: 'npm test', output } },
  });

describe('failureCause', () => {
  it('names the failing check and its first failing test file', () => {
    expect(failureCause(failedOn('ok\nFAIL src/login.test.ts > logs in\nFAIL src/b.test.ts'))).toBe(
      'npm test: src/login.test.ts',
    );
  });

  it('names the check alone when no test file shows', () => {
    expect(failureCause(failedOn('tsc: 3 errors'))).toBe('npm test');
  });

  it('names a normalised error when no check failed', () => {
    const a = runRecord({ status: 'failed', error: 'Sandbox 4521 died at 10:31:02\nstack' });
    const b = runRecord({ status: 'failed', error: 'sandbox 77 died at 11:02:59' });
    expect(failureCause(a)).toBe('error: sandbox # died at #:#:#');
    expect(failureCause(b)).toBe(failureCause(a));
  });

  it('has no cause for a run that is not a failure, or whose cause is unknown', () => {
    expect(failureCause(runRecord({ status: 'done' }))).toBeNull();
    expect(
      failureCause(runRecord({ status: 'incomplete', error: null, handoff: null })),
    ).toBeNull();
  });

  it('names the cause of a done run whose merge failed, as a restarted run can end', () => {
    const merge = runRecord({ status: 'done', error: 'Not merged: origin/main moved' });
    expect(failureCause(merge)).toBe('error: not merged: origin/main moved');
  });

  it('has no cause for a done run held for a person', () => {
    expect(
      failureCause(runRecord({ status: 'done', error: 'Not published: push denied' })),
    ).toBeNull();
  });
});
