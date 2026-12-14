import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { newBatch, writeBatchSync } from '#/batches';
import { writeHealth } from '#/health';
import { pauseProject } from '#/projects';
import { MACHINE_PATHS } from './constants.ts';
import { listedProjects, projectStatusesNow } from './machine-projects.ts';

vi.mock('./constants.ts', async (importOriginal) => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join: joinPath } = await import('node:path');
  const actual = await importOriginal<typeof import('./constants.ts')>();
  const home = mkdtempSync(joinPath(tmpdir(), 'machine-projects-'));
  const state = joinPath(home, '.local', 'state', 'sandwright');
  return {
    ...actual,
    MACHINE_PATHS: {
      ...actual.MACHINE_PATHS,
      home,
      configFile: joinPath(home, '.config', 'sandwright', 'config.json'),
      controlDir: joinPath(state, 'control'),
      batchesDir: joinPath(state, 'batches'),
    },
  };
});

const { home } = MACHINE_PATHS;

const writeConfig = (config: unknown) => {
  mkdirSync(dirname(MACHINE_PATHS.configFile), { recursive: true });
  writeFileSync(MACHINE_PATHS.configFile, JSON.stringify(config));
};

describe('listedProjects', () => {
  it('expands ~ in each repo to the home folder', () => {
    const projects = listedProjects({
      projects: [{ repo: '~/work/app', dailyBudgetMs: null, parallel: 2 }],
      defaults: {},
    });

    expect(projects).toEqual([
      { repo: join(home, 'work', 'app'), dailyBudgetMs: null, parallel: 2 },
    ]);
  });

  it('lists none when the machine file has no projects', () => {
    expect(listedProjects({ defaults: {} })).toEqual([]);
  });
});

describe('projectStatusesNow health issue', () => {
  it('names the factory-health issue behind a paused project', async () => {
    writeConfig({ projects: [{ repo: '~/held' }] });
    const repo = join(home, 'held');
    await pauseProject({ dir: MACHINE_PATHS.controlDir, repo, now: new Date() });
    await writeHealth({
      dir: MACHINE_PATHS.controlDir,
      repo,
      state: { since: '2026-12-08T10:00:00Z', issue: 77, cause: null, checkedAt: null },
    });

    const [status] = await projectStatusesNow();

    expect(status?.healthIssue).toBe(77);
  });
});

describe('projectStatusesNow', () => {
  it('reports a paused project as paused, and one with no live watch as not watching', async () => {
    writeConfig({ projects: [{ repo: '~/one' }, { repo: '~/two' }] });
    await pauseProject({
      dir: MACHINE_PATHS.controlDir,
      repo: join(home, 'one'),
      now: new Date('2026-12-08T10:00:00Z'),
    });

    const statuses = await projectStatusesNow();

    expect(statuses.map(({ repo, state }) => ({ repo, state }))).toEqual([
      { repo: join(home, 'one'), state: 'paused' },
      { repo: join(home, 'two'), state: 'not watching' },
    ]);
  });
});

describe('projectStatusesNow when a watch process is killed', () => {
  it('turns from watching to not watching on the next read', async () => {
    writeConfig({ projects: [{ repo: '~/app' }] });
    const repo = join(home, 'app');
    const watch = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)']);
    writeBatchSync({
      dir: MACHINE_PATHS.batchesDir,
      batch: newBatch({
        id: '2026-12-08T10-00-00-000Z-ab12',
        pid: watch.pid ?? 0,
        cwd: repo,
        argv: ['--watch'],
        options: { parallel: 1, merge: false, budgetMs: null, watch: true },
        runIds: [],
        resume: null,
        now: new Date('2026-12-08T10:00:00Z'),
      }),
    });

    const [before] = await projectStatusesNow();
    watch.kill('SIGKILL');
    await once(watch, 'exit');
    const [after] = await projectStatusesNow();

    expect([before?.state, after?.state]).toEqual(['watching', 'not watching']);
  });
});
