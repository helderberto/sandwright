import { join } from 'node:path';
import { it } from '#/test-support';
import { readFailingChecks, settleReadiness } from './settle-readiness.ts';
import type { ReadyCheck } from './types.ts';

const gh = (ok: boolean): ReadyCheck => ({
  name: 'gh',
  ok,
  reason: ok ? 'signed in' : 'not signed in',
});
const disk = (ok: boolean): ReadyCheck => ({ name: 'disk', ok, reason: ok ? 'enough' : 'low' });

const setup = (tempDir: string) => {
  const file = join(tempDir, 'state', 'readiness.json');
  const alert = vi.fn<(started: readonly ReadyCheck[]) => Promise<void>>().mockResolvedValue();
  const settle = (...checks: readonly ReadyCheck[]) =>
    settleReadiness({
      readiness: { ok: checks.every(({ ok }) => ok), checks },
      file,
      alert,
    });
  return { file, alert, settle };
};

describe('settleReadiness', () => {
  it('alerts when a check starts failing', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);

    await settle(gh(false), disk(true));

    expect(alert).toHaveBeenCalledExactlyOnceWith([gh(false)]);
  });

  it('stays quiet while the check keeps failing', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);

    await settle(gh(false));
    await settle(gh(false));
    await settle(gh(false));

    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('alerts again once the check recovered and then fails again', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);

    await settle(gh(false));
    await settle(gh(true));
    await settle(gh(false));

    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('alerts only for the checks that started failing', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);

    await settle(gh(false), disk(true));
    await settle(gh(false), disk(false));

    expect(alert).toHaveBeenLastCalledWith([disk(false)]);
  });

  it('never alerts while every check passes', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);

    await settle(gh(true), disk(true));

    expect(alert).not.toHaveBeenCalled();
  });

  it('stays quiet after a restart, which reads the same file', async ({ tempDir }) => {
    const first = setup(tempDir);
    await first.settle(gh(false));
    const restarted = setup(tempDir);

    await restarted.settle(gh(false));

    expect(restarted.alert).not.toHaveBeenCalled();
  });

  it('does not repeat an alert that failed to send', async ({ tempDir }) => {
    const { alert, settle } = setup(tempDir);
    alert.mockRejectedValueOnce(new Error('push down'));

    await expect(settle(gh(false))).rejects.toThrow('push down');
    await settle(gh(false));

    expect(alert).toHaveBeenCalledTimes(1);
  });
});

describe('readFailingChecks', () => {
  it('lists the checks failing at the last poll', async ({ tempDir }) => {
    const { file, settle } = setup(tempDir);

    await settle(gh(false), disk(true));

    expect(await readFailingChecks(file)).toEqual([gh(false)]);
  });

  it('is empty once they recover, or before any poll', async ({ tempDir }) => {
    const { file, settle } = setup(tempDir);
    expect(await readFailingChecks(file)).toEqual([]);

    await settle(gh(false));
    await settle(gh(true));

    expect(await readFailingChecks(file)).toEqual([]);
  });

  it('is empty when the file is garbage', async ({ tempDir }) => {
    const { file, settle } = setup(tempDir);
    await settle(gh(false));
    const { writeFile } = await import('node:fs/promises');
    await writeFile(file, 'not json');

    expect(await readFailingChecks(file)).toEqual([]);
  });
});
