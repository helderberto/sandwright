import { reportAction } from './report-action.ts';

describe('reportAction', () => {
  it('prints what an action did and succeeds', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(reportAction({ ok: true, message: 'Asked run-a to stop.' })).toBe(0);
    expect(log).toHaveBeenCalledWith('Asked run-a to stop.');
  });

  it('prints why it refused and fails', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(reportAction({ ok: false, reason: 'run-a already ended: done.' })).toBe(1);
    expect(error).toHaveBeenCalledWith('run-a already ended: done.');
  });
});
