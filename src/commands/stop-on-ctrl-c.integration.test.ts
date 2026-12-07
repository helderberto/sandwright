import { readRunRecord, writeRunRecord } from '#/run-state';
import { runRecord, it } from '#/test-support';
import { stopOnCtrlC } from './stop-on-ctrl-c.ts';

describe('stopOnCtrlC', () => {
  it("saves live runs as stopped, then aborts, ahead of Sandcastle's exiting handler", async ({
    tempDir,
  }) => {
    const prepend = vi.spyOn(process, 'prependOnceListener').mockReturnValue(process);
    const running = runRecord({ id: 'a', status: 'running', finishedAt: null, pid: process.pid });
    await writeRunRecord({ dir: tempDir, record: running });
    const controller = new AbortController();

    const ids = vi.fn<() => readonly string[]>().mockReturnValue([]);
    stopOnCtrlC({ controller, records: { dir: tempDir, ids } });
    ids.mockReturnValue(['a']);
    const [[event, handler]] = prepend.mock.calls as unknown as [[string, () => void]];
    handler();

    expect(event).toBe('SIGINT');
    expect(await readRunRecord({ dir: tempDir, id: 'a' })).toMatchObject({
      status: 'stopped',
      error: 'Stopped with Ctrl-C',
    });
    expect(controller.signal.reason).toEqual(new Error('Stopped with Ctrl-C'));
  });
});
