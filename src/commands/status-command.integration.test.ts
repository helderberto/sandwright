import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const ESCAPE = '\u001B';

const sandwright = ({ home, args }: { home: string; args: readonly string[] }) =>
  spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, NODE_OPTIONS: '' },
  });

const seed = async (home: string) => {
  const dir = join(home, '.local', 'state', 'sandwright', 'runs');
  const queuedAt = new Date().toISOString();
  await writeRunRecord({
    dir,
    record: runRecord({
      id: 'sandwright-docs-20261205-1130',
      name: 'docs',
      status: 'running',
      phase: 'working',
      pid: process.pid,
      queuedAt,
      finishedAt: null,
    }),
  });
  await writeRunRecord({
    dir,
    record: runRecord({
      id: 'sandwright-42-sort-20261205-1130',
      name: '42-sort',
      issue: { number: 42, title: 'Sort' },
      status: 'failed',
      error: 'Something broke',
      queuedAt,
    }),
  });
};

describe('sandwright status', () => {
  it('prints what runs and what needs you, as plain text in a pipe', async ({ tempDir }) => {
    await seed(tempDir);

    const result = sandwright({ home: tempDir, args: ['status'] });

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Running \(1\)\n {2}\w{6} +docs +working/);
    expect(result.stdout).toMatch(/Needs you \(1\)\n {2}! \w{6} +#42 +failed: Something broke/);
    expect(result.stdout).not.toContain(ESCAPE);
  });

  it('prints the same plain text with --once', async ({ tempDir }) => {
    await seed(tempDir);

    const piped = sandwright({ home: tempDir, args: ['status'] });
    const once = sandwright({ home: tempDir, args: ['status', '--once'] });

    // The Dashboard line probes the host's real port, so a live dashboard can flip it between calls.
    const withoutDashboard = (stdout: string) => stdout.replace(/^Dashboard: .*$/mu, '');
    expect(once.status).toBe(0);
    expect(withoutDashboard(once.stdout)).toBe(withoutDashboard(piped.stdout));
  });

  it('prints the same as JSON with --json', async ({ tempDir }) => {
    await seed(tempDir);

    const result = sandwright({ home: tempDir, args: ['status', '--json'] });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      running: [expect.objectContaining({ task: 'docs', phase: 'working' })],
      needsYou: [expect.objectContaining({ task: '#42', cause: 'Something broke' })],
      queues: [],
      limits: { maxAgents: null, running: 1, pausedUntil: null },
      usage: null,
      dashboardUrl: expect.toBeOneOf([null, expect.any(String)]),
    });
  });
});
