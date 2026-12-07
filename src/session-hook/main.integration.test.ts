import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { COMPACT_HEADING } from './compact-note.ts';
import { SESSION_HOOK_DIR, sessionHooks } from './session-hooks.ts';
import type { Section } from './types.ts';

const NOTE = '.sandwright/handoff.md';

const GIT_ENV = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = ({ repo, args }: { repo: string; args: readonly string[] }) =>
  execFileSync('git', args, { cwd: repo, env: { ...process.env, ...GIT_ENV }, encoding: 'utf8' });

const initRepo = (repo: string) => {
  git({ repo, args: ['init', '-q'] });
  git({ repo, args: ['commit', '-q', '--allow-empty', '-m', 'base'] });
  return git({ repo, args: ['rev-parse', 'HEAD'] }).trim();
};

const writeNote = ({ repo, text }: { repo: string; text: string }) => {
  mkdirSync(join(repo, '.sandwright'), { recursive: true });
  writeFileSync(join(repo, NOTE), text);
};

const runHook = ({
  repo,
  event,
  sections = [],
  base = git({ repo, args: ['rev-parse', 'HEAD'] }).trim(),
}: {
  repo: string;
  event: string;
  sections?: readonly Section[];
  base?: string;
}) => {
  const command =
    sessionHooks({ note: NOTE, base, sections }).SessionStart[0]?.hooks[0]?.command ?? '';
  const result = spawnSync(
    process.execPath,
    [join(SESSION_HOOK_DIR, 'main.ts'), command.split(' ').at(-1) ?? ''],
    { cwd: repo, input: JSON.stringify({ hook_event_name: event }), encoding: 'utf8' },
  );
  return { exitCode: result.status, stdout: result.stdout, stderr: result.stderr };
};

describe('session hook', () => {
  it('prints the issue and the live handoff note on SessionStart', async ({ tempDir }) => {
    initRepo(tempDir);
    writeNote({ repo: tempDir, text: '- **Next**: the docs\n' });

    const result = runHook({
      repo: tempDir,
      event: 'SessionStart',
      sections: [{ title: 'The issue', text: '#7 Add a flag' }],
    });

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('## The issue\n\n#7 Add a flag');
    expect(result.stdout).toContain('## The handoff note');
    expect(result.stdout).toContain('- **Next**: the docs');
  });

  it('skips the note when there is none, and prints nothing with no context', async ({
    tempDir,
  }) => {
    initRepo(tempDir);

    const withIssue = runHook({
      repo: tempDir,
      event: 'SessionStart',
      sections: [{ title: 'The issue', text: '#7 Add a flag' }],
    });

    expect(withIssue.stdout).not.toContain('## The handoff note');
    expect(runHook({ repo: tempDir, event: 'SessionStart' })).toEqual({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });
  });

  it("writes the commits and the worktree's state into the note on PreCompact", async ({
    tempDir,
  }) => {
    initRepo(tempDir);
    writeNote({ repo: tempDir, text: '- **Done**: nothing yet\n' });
    const base = git({ repo: tempDir, args: ['rev-parse', 'HEAD'] }).trim();
    git({ repo: tempDir, args: ['commit', '-q', '--allow-empty', '-m', 'feat: a flag'] });
    writeFileSync(join(tempDir, 'flag.ts'), 'export const flag = 1;\n');
    const result = runHook({ repo: tempDir, event: 'PreCompact', base });
    const note = readFileSync(join(tempDir, NOTE), 'utf8');

    expect(result.exitCode).toBe(0);
    expect(note).toContain('- **Done**: nothing yet');
    expect(note).toContain(COMPACT_HEADING);
    expect(note).toContain('feat: a flag');
    expect(note).toContain('?? flag.ts');
  });

  it('starts the note on PreCompact when the agent kept none', async ({ tempDir }) => {
    initRepo(tempDir);

    expect(runHook({ repo: tempDir, event: 'PreCompact' }).exitCode).toBe(0);
    expect(readFileSync(join(tempDir, NOTE), 'utf8')).toContain(COMPACT_HEADING);
  });
});
