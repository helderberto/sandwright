import { shortRunId } from '#/shared';
import { runRecord } from '#/test-support';
import { expandRunId } from './expand-run-id.ts';

const login = runRecord({ id: 'sandwright-fix-login-20261205-0930' });
const logout = runRecord({ id: 'sandwright-fix-logout-20261205-0930' });
const deps = { readRecords: async () => [login, logout] };

describe('expandRunId', () => {
  it('keeps a full id', async () => {
    await expect(expandRunId(login.id, deps)).resolves.toEqual({ ok: true, runId: login.id });
  });

  it('expands a short id to the full id', async () => {
    await expect(expandRunId(shortRunId(logout.id), deps)).resolves.toEqual({
      ok: true,
      runId: logout.id,
    });
  });

  it('expands a prefix that matches one run', async () => {
    await expect(expandRunId('sandwright-fix-logo', deps)).resolves.toEqual({
      ok: true,
      runId: logout.id,
    });
  });

  it('lists the runs an ambiguous prefix matches', async () => {
    await expect(expandRunId('sandwright-fix-log', deps)).resolves.toEqual({
      ok: false,
      reason: [
        '"sandwright-fix-log" matches 2 runs. Give more of the id:',
        `  ${shortRunId(login.id)}  ${login.id}`,
        `  ${shortRunId(logout.id)}  ${logout.id}`,
      ].join('\n'),
    });
  });

  it('refuses an id no run has', async () => {
    await expect(expandRunId('gone', deps)).resolves.toEqual({
      ok: false,
      reason: 'No run gone. sandwright runs lists the last seven days of runs',
    });
  });

  it('refuses an id that is not a run id, without reading', async () => {
    const readRecords = vi.fn(deps.readRecords);

    await expect(expandRunId('../etc/passwd', { readRecords })).resolves.toEqual({
      ok: false,
      reason: 'Invalid run id "../etc/passwd": use the id sandwright runs lists',
    });
    expect(readRecords).not.toHaveBeenCalled();
  });
});
