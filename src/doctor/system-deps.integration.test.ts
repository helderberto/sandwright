import { execFile } from 'node:child_process';
import { chmod, mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { it } from '#/test-support';
import { runDoctor } from './run-doctor.ts';
import { createSystemDeps } from './system-deps.ts';

const packageJson = fileURLToPath(new URL('../../package.json', import.meta.url));
const TOKEN = 'sk-ant-oat01-not-a-real-token';

const statusById = (results: readonly { id: string; status: string }[]) =>
  Object.fromEntries(results.map(({ id, status }) => [id, status]));

describe('createSystemDeps', () => {
  it('tells a missing binary from a failing one', async () => {
    const { exec } = createSystemDeps({ packageJson });

    await expect(exec({ bin: 'sandwright-no-such-binary', args: [] })).resolves.toMatchObject({
      ok: false,
      missing: true,
    });
    await expect(
      exec({ bin: process.execPath, args: ['-e', 'console.error("nope"); process.exit(3)'] }),
    ).resolves.toEqual({ ok: false, stdout: '', error: 'nope', missing: false });
  });

  it('runs doctor against a home and a repo on disk', async ({ tempDir }) => {
    const home = join(tempDir, 'home');
    const repo = join(tempDir, 'app');
    const configDir = join(home, '.config', 'sandwright');
    await mkdir(join(home, 'skills'), { recursive: true });
    await mkdir(configDir, { recursive: true });
    await writeFile(join(configDir, 'config.json'), JSON.stringify({ skillsDir: '~/skills' }));
    await writeFile(join(configDir, 'env'), `CLAUDE_CODE_OAUTH_TOKEN=${TOKEN}\n`);
    await chmod(join(configDir, 'env'), 0o644);
    await mkdir(join(repo, '.sandwright', 'briefs'), { recursive: true });
    await promisify(execFile)('git', ['init', '--quiet'], { cwd: repo });
    await writeFile(
      join(repo, '.sandwright', 'config.json'),
      JSON.stringify({ copyToWorktree: ['node_modules'] }),
    );
    await writeFile(join(repo, '.sandwright', 'briefs', 'task.md'), 'Do it.');
    const paths = {
      home,
      configFile: join(configDir, 'config.json'),
      envFile: join(configDir, 'env'),
      logsDir: join(home, '.local', 'state', 'sandwright', 'logs'),
      runsDir: join(home, '.local', 'state', 'sandwright', 'runs'),
      controlDir: join(home, '.local', 'state', 'sandwright', 'control'),
      distDir: join(tempDir, 'dist'),
      usageFile: join(home, '.local', 'state', 'sandwright', 'usage.json'),
    };

    const results = await runDoctor({
      deps: createSystemDeps({ packageJson }),
      facts: {
        platform: 'linux',
        uid: 1000,
        user: 'me',
        headless: false,
        nodeVersion: process.versions.node,
        cores: 8,
        memoryMb: 16_384,
        hostEnv: {},
        paths,
        repo,
        timeoutMs: 15_000,
        now: new Date(),
      },
    });

    expect(statusById(results)).toMatchObject({
      node: 'ok',
      user: 'ok',
      login: 'warn',
      'machine-config': 'ok',
      skills: 'ok',
      project: 'ok',
      'project-config': 'ok',
      'copy-paths': 'warn',
      briefs: 'ok',
      'state-dirs': 'ok',
      dashboard: 'warn',
      'plan-usage': 'warn',
    });
    expect(results.find(({ id }) => id === 'login')).toMatchObject({
      detail: expect.stringContaining('CLAUDE_CODE_OAUTH_TOKEN from ~/.config/sandwright/env'),
      fix: 'chmod 600 ~/.config/sandwright/env',
    });
    expect(JSON.stringify(results)).not.toContain(TOKEN);
    expect((await stat(paths.runsDir)).isDirectory()).toBe(true);
  });
});
