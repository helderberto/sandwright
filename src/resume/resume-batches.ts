import { readBatches } from '#/batches';
import { applyResume } from './apply-resume.ts';
import { batchAlive } from './batch-alive.ts';
import { createResumeDeps, type ResumeActions } from './create-resume-deps.ts';
import { formatResume, hasWork } from './format-resume.ts';
import { planResume } from './plan-resume.ts';
import type { ResumeDeps } from './types.ts';

// Finds the batches a restart or crash cut short, says what it will do, and does it once asked.
export const resumeBatches = async ({
  yes,
  confirm,
  batchesDir,
  listed,
  settle,
  actions,
  publish,
  log,
}: {
  yes: boolean;
  // Null when nobody can answer, such as without a terminal.
  confirm: (() => Promise<boolean>) | null;
  batchesDir: string;
  listed: readonly string[];
  // Gives a restarted watch time to fail before it counts as running.
  settle: () => Promise<void>;
  actions: ResumeActions;
  publish: ResumeDeps['publish'];
  log: ResumeDeps['log'];
}) => {
  const [saved, records] = await Promise.all([readBatches(batchesDir), actions.readRecords()]);
  // Only open batches are worth a ps call each.
  const open = saved.filter((batch) => batch.endedAt === null && batch.resumedAt === null);
  const alive = await Promise.all(
    open.map(async (batch) => batchAlive({ batch, info: await actions.inspectProcess(batch.pid) })),
  );
  const plans = planResume({
    batches: open.filter((_, i) => !alive[i]),
    records,
    listed,
    now: actions.now(),
  });
  formatResume(plans).forEach((line) => log(line));
  if (!plans.some(hasWork)) {
    return 0;
  }
  if (!yes) {
    if (confirm === null) {
      log('Run sandwright resume --yes to do it.');
      return 0;
    }
    if (!(await confirm())) {
      return 0;
    }
  }
  const failed = await applyResume(
    plans,
    createResumeDeps({ batchesDir, actions, publish, settle, log }),
  );
  return failed > 0 ? 1 : 0;
};
