import { appendFile } from 'node:fs/promises';
import type { SandboxSession } from '#/runners';
import { errorMessage, worktreeOf, type Job, type Outcome } from '#/shared';
import { abortable } from './abortable.ts';
import { captureEvidence } from './capture-evidence.ts';
import type { Shell } from './tests-on-base.ts';

// After the checks pass, adds the project's evidence images to the outcome. Evidence never fails a run.
export const withEvidence = async ({
  job,
  outcome,
  session,
  signal,
  secrets,
}: {
  job: Pick<Job, 'evidence' | 'repo' | 'branch' | 'logPath'>;
  outcome: Outcome;
  session: Pick<SandboxSession, 'exec'>;
  signal: AbortSignal;
  secrets: Readonly<Record<string, string>>;
}): Promise<Outcome> => {
  if (job.evidence === undefined || !outcome.completed || outcome.commits === 0) {
    return outcome;
  }
  const log = (text: string) => appendFile(job.logPath, text);
  const exec: Shell = (command) => abortable({ signal, work: session.exec(command) });
  try {
    const images = await captureEvidence({
      evidence: job.evidence,
      worktree: worktreeOf(job),
      secrets: Object.values(secrets),
      exec,
      log,
    });
    return images.length === 0 ? outcome : { ...outcome, evidence: images };
  } catch (error) {
    await log(`sandwright: evidence failed: ${errorMessage(error)}\n`);
    return outcome;
  }
};
