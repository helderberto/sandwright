import { homedir } from 'node:os';
import { join } from 'node:path';
import { ALWAYS_ALIVE_PID } from './constants.ts';
import { sampleRuns } from './sample-runs.ts';

const LOGS_DIR = '/tmp/sandwright-screenshots/logs';
const runs = sampleRuns(LOGS_DIR);
const ATTENTION = ['failed', 'incomplete', 'stopped', 'interrupted'];
const LIVE = ['queued', 'running', 'paused'];

describe('sampleRuns', () => {
  it('holds a running run with a phase', () => {
    expect(runs.some(({ status, phase }) => status === 'running' && phase !== null)).toBe(true);
  });

  it('holds a queued run and a paused run', () => {
    expect(runs.map(({ status }) => status)).toEqual(expect.arrayContaining(['queued', 'paused']));
  });

  it('holds a done run that merged', () => {
    const merged = runs.filter(
      ({ status, batch, prUrl }) => status === 'done' && batch?.merge === true && prUrl !== null,
    );
    expect(merged).not.toHaveLength(0);
  });

  it('holds runs needing attention that failed the same way, so they group', () => {
    const errors = runs
      .filter(({ status }) => ATTENTION.includes(status))
      .flatMap(({ error }) => (error === null ? [] : [error]));
    expect(errors.length - new Set(errors).size).toBeGreaterThan(0);
  });

  it('spans two projects, so the rail shows', () => {
    expect(new Set(runs.map(({ repo }) => repo)).size).toBeGreaterThanOrEqual(2);
  });

  it('keeps live runs on a pid that is always alive', () => {
    const live = runs.filter(({ status }) => LIVE.includes(status));
    expect(live.map(({ pid }) => pid)).toEqual(live.map(() => ALWAYS_ALIVE_PID));
  });

  it('points every log inside the fixture logs folder', () => {
    expect(runs.filter(({ logPath }) => !logPath.startsWith(`${LOGS_DIR}/`))).toEqual([]);
  });

  it('names made-up repos and paths, never under the home or real state folder', () => {
    const state = join(homedir(), '.local', 'state', 'sandwright');
    const paths = runs.flatMap(({ repo, logPath, brief }) => [repo, logPath, brief]);
    expect(paths.filter((path) => path.startsWith(homedir()) || path.startsWith(state))).toEqual(
      [],
    );
  });
});
