import type { RunRecord } from '#/shared';
import { failRun } from './fail-run.ts';

const RUN = '20261207-1000-fix-login-ab12';
const record = { id: RUN, repo: '/work/app' } as RunRecord;

describe('failRun', () => {
  it("opens the run's fix issue with the note", async () => {
    const openFix = vi.fn(async () => 'https://github.com/me/app/issues/20');

    const result = await failRun(
      { runId: RUN, note: '  Safari flips it ' },
      { readRecord: async () => record, openFix },
    );

    expect(openFix).toHaveBeenCalledWith(record, 'Safari flips it');
    expect(result).toEqual({
      ok: true,
      message: `Opened https://github.com/me/app/issues/20 to fix ${RUN}`,
    });
  });

  it('says why when the issue is not opened', async () => {
    const result = await failRun(
      { runId: RUN, note: '' },
      {
        readRecord: async () => record,
        openFix: async () => {
          throw new Error(`${RUN} has no open follow-up`);
        },
      },
    );

    expect(result).toEqual({ ok: false, reason: `Not opened: ${RUN} has no open follow-up` });
  });

  it('refuses a run that does not exist', async () => {
    const result = await failRun(
      { runId: RUN, note: '' },
      { readRecord: async () => null, openFix: vi.fn() },
    );

    expect(result.ok).toBe(false);
  });
});
