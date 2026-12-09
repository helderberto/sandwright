import type { Exec } from '#/exec';
import { fetchDefault } from '#/merge';
import type { Job, Preflight } from '#/shared';
import { withSlot, type Slots } from '#/slots';

// Runs the job's checks on the default branch as it stands now, in a check slot.
// Resolves to the first check that fails, or null when they all pass.
export const checkMain =
  ({
    preflight,
    git,
    slots,
    signal,
  }: {
    preflight: Preflight;
    git: Exec;
    slots: Slots;
    signal: AbortSignal;
  }) =>
  async (job: Job) => {
    const { ref } = await fetchDefault(git);
    const branch = `${job.branch}-main`;
    await git(['branch', '-f', branch, ref]);
    try {
      return await withSlot({ slots, holder: { pid: process.pid, runId: branch }, signal }, () =>
        preflight({ ...job, branch }, signal),
      );
    } finally {
      await git(['branch', '-D', branch]).catch(() => '');
    }
  };
