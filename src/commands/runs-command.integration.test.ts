import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeRunRecord } from '#/run-state';
import { shortRunId } from '#/shared';
import { it, runRecord } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const ID = 'sandwright-42-sort-20261205-1130';

const runs = ({ home, args }: { home: string; args: readonly string[] }) =>
  spawnSync(process.execPath, [cli, 'runs', ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, NODE_OPTIONS: '' },
  });

const seed = (home: string) =>
  writeRunRecord({
    dir: join(home, '.local', 'state', 'sandwright', 'runs'),
    record: runRecord({
      id: ID,
      issue: { number: 42, title: 'Sort' },
      status: 'failed',
      queuedAt: new Date().toISOString(),
    }),
  });

const shape = {
  id: ID,
  shortId: shortRunId(ID),
  status: 'failed',
  actions: expect.any(Array),
  triage: expect.objectContaining({ attention: true }),
};

describe('sandwright runs --json', () => {
  it('prints every run as a JSON array', async ({ tempDir }) => {
    await seed(tempDir);

    const result = runs({ home: tempDir, args: ['--json'] });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([expect.objectContaining(shape)]);
  });

  it('carries the run file fields', async ({ tempDir }) => {
    await seed(tempDir);

    const [run] = JSON.parse(runs({ home: tempDir, args: ['--json'] }).stdout);

    expect(run).toMatchObject({
      version: 1,
      agent: 'claude-code',
      sessionId: null,
      worktree: expect.stringContaining('.sandwright/worktrees/'),
      updatedAt: expect.any(String),
      repo: '/home/me/app',
      branch: 'sandwright/fix-login-20261205-0930',
      model: 'claude-opus-5-5',
    });
  });

  it('prints one run as a JSON object, by its short id', async ({ tempDir }) => {
    await seed(tempDir);

    const result = runs({ home: tempDir, args: [shortRunId(ID), '--json'] });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(expect.objectContaining(shape));
  });
});

describe('sandwright runs --stats', () => {
  const seedMerged = (home: string) =>
    writeRunRecord({
      dir: join(home, '.local', 'state', 'sandwright', 'runs'),
      record: runRecord({
        id: 'sandwright-7-merged-20261205-1130',
        status: 'done',
        model: 'big',
        batch: { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null },
        queuedAt: new Date().toISOString(),
        startedAt: new Date().toISOString(),
      }),
    });

  it('prints the scoreboard per agent and model', async ({ tempDir }) => {
    await seedMerged(tempDir);

    const result = runs({ home: tempDir, args: ['--stats'] });

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/MERGED/);
    expect(result.stdout).toMatch(/claude-code\s+big\s+1 of 1 \(100%\)/);
  });

  it('prints the rows as JSON', async ({ tempDir }) => {
    await seedMerged(tempDir);

    const result = runs({ home: tempDir, args: ['--stats', '--json', '--window', 'all'] });

    expect(JSON.parse(result.stdout)).toEqual([
      expect.objectContaining({ agent: 'claude-code', model: 'big', merged: 1, finished: 1 }),
    ]);
  });
});
