import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { continueRun, expandRunId } from '#/actions';
import { queueRunnerDeps } from './queue-runner-deps.ts';

vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:child_process')>()),
  spawn: vi.fn(),
}));
vi.mock('#/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/actions')>()),
  expandRunId: vi.fn(),
  continueRun: vi.fn(),
}));

const deps = () => queueRunnerDeps({ dir: '/state/batch-queue', repo: '/repo' });

const exitWith = (code: number | null) => {
  vi.mocked(spawn).mockImplementation(() => {
    const child = new EventEmitter();
    setImmediate(() => child.emit('close', code, null));
    return child as ReturnType<typeof spawn>;
  });
};

const RUN_ID = '20261208-0050-abcd';

describe('queueRunnerDeps', () => {
  describe('runForeground', () => {
    it('runs sandwright in the repo and resolves when it exits cleanly', async () => {
      exitWith(0);

      await deps().runForeground(['run', '--issues', '160']);

      expect(spawn).toHaveBeenCalledWith(
        process.execPath,
        expect.arrayContaining(['run', '--issues', '160']),
        expect.objectContaining({ cwd: '/repo', stdio: 'inherit' }),
      );
    });

    it('rejects naming the exit code when the run fails', async () => {
      exitWith(3);

      await expect(deps().runForeground(['run', '--issues', '160'])).rejects.toThrow(
        'exited with code 3',
      );
    });
  });

  describe('startDetached', () => {
    it('returns the pid of the continued run', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => undefined);
      vi.mocked(expandRunId).mockResolvedValue({ ok: true, runId: RUN_ID });
      vi.mocked(continueRun).mockResolvedValue({
        ok: true,
        message: 'Continuing',
        pid: 4242,
        logPath: '/logs/run.log',
      });

      expect(await deps().startDetached(['continue', RUN_ID])).toBe(4242);
      expect(continueRun).toHaveBeenCalledWith(
        expect.objectContaining({ runId: RUN_ID }),
        expect.anything(),
      );
    });

    it('returns null and says why for an unknown run id', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.mocked(expandRunId).mockResolvedValue({ ok: false, reason: 'No run abc' });

      expect(await deps().startDetached(['continue', 'abc'])).toBeNull();
      expect(error).toHaveBeenCalledWith('No run abc');
      expect(continueRun).not.toHaveBeenCalled();
    });

    it('returns null and says why when continue refuses', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.mocked(expandRunId).mockResolvedValue({ ok: true, runId: RUN_ID });
      vi.mocked(continueRun).mockResolvedValue({ ok: false, reason: 'Run is still going' });

      expect(await deps().startDetached(['continue', RUN_ID])).toBeNull();
      expect(error).toHaveBeenCalledWith('Run is still going');
    });
  });
});
