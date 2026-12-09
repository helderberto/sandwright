import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { isProjectPaused, pauseProject, resumeProject } from '#/projects';
import { readRunRecords } from '#/run-state';
import { readHealth, writeHealth } from './health-file.ts';
import { isIssueClosed, openHealthIssue } from './health-issue.ts';
import { sameCauseStreak } from './same-cause-streak.ts';

interface HealthGate {
  readonly repo: string;
  readonly controlDir: string;
  readonly runsDir: string;
  readonly gh: Exec;
  readonly labels: LabelNames;
  readonly notify: (message: string) => void;
  readonly warn: (message: string) => void;
  readonly now?: () => Date;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The watch's paused check. A project pauses itself when its last runs fail the same way,
// with one health-labelled issue. Closing the issue, or resuming the project, restarts the watch.
export const healthGate = (gate: HealthGate) => {
  const { repo, controlDir: dir, runsDir, gh, labels } = gate;
  const now = gate.now ?? (() => new Date());

  const restart = async () => {
    await writeHealth({ dir, repo, state: { since: now().toISOString(), issue: null } });
    await resumeProject({ dir, repo });
  };

  const check = async (): Promise<boolean> => {
    const state = await readHealth({ dir, repo });
    const paused = await isProjectPaused({ dir, repo });
    if (state.issue !== null) {
      if (paused && !(await isIssueClosed({ gh, number: state.issue }))) {
        return true;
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
    const issue = await openHealthIssue({ gh, streak, repo, labels });
    await writeHealth({ dir, repo, state: { ...state, issue } });
    await pauseProject({ dir, repo, now: now() });
    gate.notify(`${repo} paused: runs failed the same way. See issue #${issue}`);
    return true;
  };

  return async () => {
    try {
      return await check();
    } catch (error) {
      gate.warn(`Couldn't check ${repo}'s health: ${message(error)}`);
      return isProjectPaused({ dir, repo });
    }
  };
};
