import { existsSync } from 'node:fs';
import { loadProjectConfig } from '#/config';
import { createExec, createHostGit } from '#/exec';
import { closePull, readyPull } from '#/issues';
import {
  isProcessAlive,
  readRunRecord,
  readRunRecords,
  removeRunRecord,
  writeRunRecord,
} from '#/run-state';
import { awaitStart } from './await-start.ts';
import { writeStopRequest } from './control.ts';
import { createEndComment } from './end-comment.ts';
import { parseProcessStart } from './process-start.ts';
import { spawnRun } from './spawn-run.ts';
import { recordStartPid, releaseStartLock, startLockPath, takeStartLock } from './start-lock.ts';
import type { ActionDeps, ProcessInfo } from './types.ts';

const ps = createExec({ bin: 'ps', cwd: '/' });

const inspectProcess = async (pid: number): Promise<ProcessInfo> => {
  const read = await Promise.all([
    ps(['-p', String(pid), '-o', 'command=']),
    ps(['-p', String(pid), '-o', 'lstart=']),
  ]).catch(() => null);
  if (read === null) {
    return isProcessAlive(pid) ? { kind: 'unverifiable' } : { kind: 'gone' };
  }
  const [command, lstart] = read;
  return { kind: 'found', command: command.trim(), startedAt: parseProcessStart(lstart) };
};

// Only the dashboard publishes and opens fix issues: the commands without it refuse.
const noPublishing = async () => {
  throw new Error('publishing is not available here');
};

// The real machine: run records, control requests, git and ps.
export const createActionDeps = ({
  runsDir,
  controlDir,
  logsDir,
  publishRun = noPublishing,
  openFix = noPublishing,
}: {
  runsDir: string;
  controlDir: string;
  logsDir: string;
  publishRun?: ActionDeps['publishRun'];
  openFix?: ActionDeps['openFix'];
}): ActionDeps => ({
  logsDir,
  readRecord: (id) => readRunRecord({ dir: runsDir, id }),
  readRecords: () => readRunRecords({ dir: runsDir }),
  removeRecord: (id) => removeRunRecord({ dir: runsDir, id }),
  writeRecord: (record) => writeRunRecord({ dir: runsDir, record }),
  endComment: createEndComment({
    gh: (repo) => createExec({ bin: 'gh', cwd: repo }),
    warn: console.warn,
    labels: async (repo) => (await loadProjectConfig(repo)).labels,
    readRecords: () => readRunRecords({ dir: runsDir }),
  }),
  requestStop: (id) => writeStopRequest({ dir: controlDir, runId: id, now: new Date() }),
  inspectProcess,
  git: createHostGit,
  spawnRun,
  lockStart: async (runId) => {
    const path = startLockPath({ dir: controlDir, runId });
    return (await takeStartLock({ path, now: new Date() })) ? path : null;
  },
  unlockStart: releaseStartLock,
  recordStartPid,
  awaitStart,
  fileExists: existsSync,
  publishRun,
  changePull: ({ record, change }) => {
    const gh = createExec({ bin: 'gh', cwd: record.repo });
    const url = record.prUrl ?? '';
    return change === 'ready' ? readyPull({ gh, url }) : closePull({ gh, url });
  },
  openFix,
  now: () => new Date(),
});
