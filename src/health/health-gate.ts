import type { CheckResult } from '#/doctor';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { isProjectPaused, pauseProject, resumeProject } from '#/projects';
import { readRunRecords } from '#/run-state';
import { RECHECK_MS } from './constants.ts';
import { readHealth, writeHealth } from './health-file.ts';
import { closeHealthIssue, isIssueClosed, raiseHealthIssue } from './health-issue.ts';
import { machineReport, streakReport } from './health-report.ts';
import { causeCleared, causeOfStreak, clearedReason, failingCheck } from './pause-cause.ts';
import { sameCauseStreak } from './same-cause-streak.ts';
import type { HealthState } from './types.ts';

interface HealthGate {
  readonly repo: string;
  readonly controlDir: string;
  readonly runsDir: string;
  readonly gh: Exec;
  readonly labels: LabelNames;
  readonly notify: (message: string) => void;
  readonly warn: (message: string) => void;
  readonly now?: () => Date;
  // The doctor checks on this machine. A pause on a failing check lifts once it passes.
  readonly doctor?: () => Promise<readonly CheckResult[]>;
  // Whether CI on the base branch is green. A pause on a red base lifts once it is.
  readonly baseCleared?: () => Promise<boolean>;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The watch's paused check, and the way to pause it for a machine that keeps failing.
// A project pauses itself when its last runs fail the same way, or when machine stops won't clear.
// Both go on the project's one open health issue. The watch rechecks the cause every
// RECHECK_MS and lifts the pause when it clears. Closing the issue, or resuming the project,
// lifts it too, and counting starts again from there.
export const healthGate = (gate: HealthGate) => {
  const { repo, controlDir: dir, runsDir, gh, labels } = gate;
  const now = gate.now ?? (() => new Date());

  const restart = async () => {
    await writeHealth({
      dir,
      repo,
      state: { since: now().toISOString(), issue: null, cause: null, checkedAt: null },
    });
    await resumeProject({ dir, repo });
  };

  // Rechecks a pause's cause, at most once per RECHECK_MS, and lifts the pause when it's gone.
  const lifted = async ({ state, issue }: { state: HealthState; issue: number }) => {
    const { cause, checkedAt } = state;
    const due = checkedAt === null || now().getTime() - Date.parse(checkedAt) >= RECHECK_MS;
    if (cause === null || cause.kind === 'manual' || !due) {
      return false;
    }
    await writeHealth({ dir, repo, state: { ...state, checkedAt: now().toISOString() } });
    if (!(await causeCleared({ cause, doctor: gate.doctor, baseCleared: gate.baseCleared }))) {
      return false;
    }
    await closeHealthIssue({ gh, number: issue, reason: clearedReason(cause) });
    await restart();
    gate.notify(`${repo} resumed: ${clearedReason(cause)}`);
    return true;
  };

  const check = async (): Promise<boolean> => {
    const state = await readHealth({ dir, repo });
    const paused = await isProjectPaused({ dir, repo });
    if (state.issue !== null) {
      if (paused && !(await isIssueClosed({ gh, number: state.issue }))) {
        return !(await lifted({ state, issue: state.issue }));
      }
      await restart();
      return false;
    }
    if (paused) {
      return true;
    }
    const streak = sameCauseStreak({
      records: await readRunRecords({ dir: runsDir }),
      repo,
      since: state.since,
    });
    if (streak === null) {
      return false;
    }
    const cause = causeOfStreak(streak);
    const auto = cause.kind === 'base' ? gate.baseCleared !== undefined : false;
    const issue = await raiseHealthIssue({
      gh,
      report: streakReport({ streak, repo, auto }),
      labels,
    });
    await writeHealth({
      dir,
      repo,
      state: { ...state, issue, cause, checkedAt: now().toISOString() },
    });
    await pauseProject({ dir, repo, now: now() });
    gate.notify(`${repo} paused: runs failed the same way. See issue #${issue}`);
    return true;
  };

  // Whether the project is paused for the machine: false when every doctor check passes.
  const stalled = async (): Promise<boolean> => {
    if (gate.doctor === undefined) {
      return false;
    }
    if (await isProjectPaused({ dir, repo })) {
      return true;
    }
    const failing = failingCheck(await gate.doctor());
    if (failing === null) {
      return false;
    }
    const state = await readHealth({ dir, repo });
    const issue = await raiseHealthIssue({
      gh,
      report: machineReport({ check: failing, repo }),
      labels,
    });
    await writeHealth({
      dir,
      repo,
      state: {
        ...state,
        issue,
        cause: { kind: 'machine', check: failing.id },
        checkedAt: now().toISOString(),
      },
    });
    await pauseProject({ dir, repo, now: now() });
    gate.notify(`${repo} paused: the machine keeps failing. See issue #${issue}`);
    return true;
  };

  const guarded = <T>({ run, fallback }: { run: () => Promise<T>; fallback: () => Promise<T> }) =>
    run().catch((error: unknown) => {
      gate.warn(`Couldn't check ${repo}'s health: ${message(error)}`);
      return fallback();
    });

  return {
    paused: () => guarded({ run: check, fallback: () => isProjectPaused({ dir, repo }) }),
    machineStalled: () => guarded({ run: stalled, fallback: async () => false }),
  };
};
