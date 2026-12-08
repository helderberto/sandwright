import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { writeRunRecord } from '#/run-state';
import { readSkill } from '#/skill';
import { fakeRun, it } from '#/test-support';
import { UNTRUSTED_NOTICE } from './constants.ts';

const BIN = fileURLToPath(new URL('../../bin/sandwright.js', import.meta.url));

const git = (cwd: string, args: readonly string[]) =>
  promisify(execFile)(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args],
    { cwd },
  );

const seed = async (home: string) => {
  const state = join(home, '.local', 'state', 'sandwright');
  const logsDir = join(state, 'logs');
  const repo = join(home, 'app');
  await mkdir(logsDir, { recursive: true });
  await mkdir(repo);
  await git(repo, ['init', '-q', '-b', 'main']);
  await writeFile(join(repo, 'theme.css'), 'body {}\n');
  await git(repo, ['add', '.']);
  await git(repo, ['commit', '-q', '-m', 'Start']);
  await git(repo, ['switch', '-q', '-c', 'sandwright/dark-mode-s2']);
  await writeFile(join(repo, 'theme.css'), 'body { background: #000; }\n');
  await git(repo, ['commit', '-q', '-am', 'Add dark mode']);
  await git(repo, ['switch', '-q', 'main']);
  const logPath = join(logsDir, 'fix-login-s1.log');
  await writeFile(logPath, 'Starting\nTests failed: 3\nGIT token ghp_abcdefghij1234\n');
  const runsDir = join(state, 'runs');
  await writeRunRecord({
    dir: runsDir,
    record: fakeRun({ repo, logPath, status: 'failed', error: 'Budget exceeded' }),
  });
  await writeRunRecord({
    dir: runsDir,
    record: fakeRun({
      id: 'sandwright-dark-mode-s2',
      batchId: 's2',
      name: 'dark-mode',
      brief: join(repo, '.sandwright/briefs/dark-mode.md'),
      repo,
      branch: 'sandwright/dark-mode-s2',
      queuedAt: '2026-12-05T02:00:00.000Z',
      logPath: join(logsDir, 'dark-mode-s2.log'),
    }),
  });
};

const connect = async (home: string, flags: readonly string[] = []) => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [BIN, 'mcp', ...flags],
    env: { PATH: process.env.PATH ?? '', HOME: home, NODE_OPTIONS: '' },
    cwd: home,
    stderr: 'pipe',
  });
  const client = new Client({ name: 'sandwright-test', version: '0.0.0' });
  await client.connect(transport);
  return client;
};

const textOf = (result: Awaited<ReturnType<Client['callTool']>>) =>
  (result.content as readonly { text: string }[]).map(({ text }) => text).join('\n');

describe('sandwright mcp', () => {
  it('serves the tools, runs and logs over stdio', async ({ tempDir }) => {
    await seed(tempDir);
    const client = await connect(tempDir);

    try {
      const { tools } = await client.listTools();
      const runs = await client.callTool({ name: 'list_runs', arguments: {} });
      const failed = await client.callTool({
        name: 'list_runs',
        arguments: { status: 'needs_attention' },
      });
      const log = await client.callTool({
        name: 'read_log',
        arguments: { id: 'sandwright-fix-login-s1', lines: 2 },
      });

      expect(client.getServerVersion()?.name).toBe('sandwright');
      expect(tools.map(({ name }) => name)).toEqual([
        'list_runs',
        'get_run',
        'read_log',
        'get_diff',
        'doctor',
      ]);
      expect(runs.structuredContent).toMatchObject({
        total: 2,
        runs: [{ id: 'sandwright-dark-mode-s2' }, { id: 'sandwright-fix-login-s1' }],
      });
      expect(textOf(runs)).toContain(UNTRUSTED_NOTICE);
      expect(failed.structuredContent).toMatchObject({
        total: 1,
        runs: [{ id: 'sandwright-fix-login-s1', error: 'Budget exceeded' }],
      });
      expect(log.structuredContent).toMatchObject({
        lines: ['Tests failed: 3', 'GIT token ***'],
      });
      expect(textOf(log)).not.toContain('ghp_abcdefghij1234');
    } finally {
      await client.close();
    }
  });

  it("reads a run's diff from its repo, and refuses an unknown run", async ({ tempDir }) => {
    await seed(tempDir);
    const client = await connect(tempDir);

    try {
      const diff = await client.callTool({
        name: 'get_diff',
        arguments: { id: 'sandwright-dark-mode-s2' },
      });
      const missing = await client.callTool({ name: 'get_run', arguments: { id: 'nope' } });

      expect(diff.structuredContent).toMatchObject({
        baseBranch: 'main',
        commits: [{ subject: 'Add dark mode' }],
        diff: expect.stringContaining('+body { background: #000; }'),
        truncated: false,
      });
      expect(missing.isError).toBe(true);
    } finally {
      await client.close();
    }
  });

  it('serves one prompt per ask, built from the shipped skill', async ({ tempDir }) => {
    const skill = await readSkill();
    const client = await connect(tempDir);

    try {
      const { prompts } = await client.listPrompts();
      const answers = await Promise.all(
        skill.asks.map(({ name }) => client.getPrompt({ name, arguments: { run: '#42' } })),
      );

      expect(prompts.map(({ name }) => name)).toEqual(skill.asks.map(({ name }) => name));
      answers.forEach(({ messages }, index) => {
        expect(messages[0]?.content).toMatchObject({
          text: expect.stringContaining(skill.preamble),
        });
        expect(messages[0]?.content).toMatchObject({
          text: expect.stringContaining(skill.asks[index]?.body ?? 'missing ask'),
        });
      });
    } finally {
      await client.close();
    }
  });

  it('acts on runs with --allow-actions, refusing and previewing as the CLI does', async ({
    tempDir,
  }) => {
    await seed(tempDir);
    const client = await connect(tempDir, ['--allow-actions']);

    try {
      const stop = await client.callTool({
        name: 'stop_run',
        arguments: { id: 'sandwright-fix-login-s1' },
      });
      const discard = await client.callTool({
        name: 'discard_run',
        arguments: { id: 'sandwright-dark-mode-s2' },
      });
      const branches = await git(join(tempDir, 'app'), ['branch', '--list', 'sandwright/*']);

      expect(stop.isError).toBeFalsy();
      expect(stop.structuredContent).toMatchObject({ ok: false });
      expect(textOf(stop)).toContain('Nothing to stop');
      expect(discard.structuredContent).toMatchObject({ ok: true, applied: false });
      expect(textOf(discard)).toContain('Add dark mode');
      expect(branches.stdout).toContain('sandwright/dark-mode-s2');
    } finally {
      await client.close();
    }
  });
});
