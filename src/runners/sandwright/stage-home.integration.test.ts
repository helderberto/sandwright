import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loginHomeOf } from '#/host-setup';
import type { Job } from '#/shared';
import { it } from '#/test-support';
import { stageHome } from './stage-home.ts';

const jobOf = ({ agent, claudeHome }: { agent: string; claudeHome: string }) =>
  ({ agent, claudeHome, branch: 'b' }) as unknown as Job;

describe('stageHome', () => {
  it('stages the Claude home for Claude Code and none for OpenCode', async ({ tempDir }) => {
    const claudeHome = join(tempDir, 'claude-home');
    await mkdir(claudeHome, { recursive: true });
    await writeFile(join(claudeHome, 'CLAUDE.md'), 'rules');
    const claudeRun = join(tempDir, 'claude-run');
    const opencodeRun = join(tempDir, 'opencode-run');
    await mkdir(claudeRun);
    await mkdir(opencodeRun);

    await stageHome({ job: jobOf({ agent: 'claude-code', claudeHome }), home: claudeRun });
    await stageHome({ job: jobOf({ agent: 'opencode', claudeHome }), home: opencodeRun });

    expect(await readdir(claudeRun)).toEqual(['CLAUDE.md']);
    expect(await readdir(opencodeRun)).toEqual([]);
    expect(loginHomeOf(jobOf({ agent: 'opencode', claudeHome }))).toContain('claude-home-login-b');
  });
});
