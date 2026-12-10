import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { stageClaudeHome } from './stage-claude-home.ts';

describe('stageClaudeHome', () => {
  it('copies AGENTS.md, CLAUDE.md and rules into the target', async ({ tempDir: dir }) => {
    const home = join(dir, 'home');
    await mkdir(join(home, '.claude', 'rules'), { recursive: true });
    await writeFile(join(home, 'AGENTS.md'), 'agents');
    await writeFile(join(home, '.claude', 'CLAUDE.md'), '@../AGENTS.md');
    await writeFile(join(home, '.claude', 'rules', 'code.md'), 'rule');
    await writeFile(join(home, '.claude', 'secrets.json'), 'nope');
    const target = join(dir, 'stage');

    await stageClaudeHome({ home, target });

    expect(await readFile(join(target, 'AGENTS.md'), 'utf8')).toBe('agents');
    expect(await readFile(join(target, '.claude', 'CLAUDE.md'), 'utf8')).toBe('@../AGENTS.md');
    expect(await readFile(join(target, '.claude', 'rules', 'code.md'), 'utf8')).toBe('rule');
    await expect(readFile(join(target, '.claude', 'secrets.json'))).rejects.toThrow();
  });

  it('skips files the home does not have', async ({ tempDir: dir }) => {
    const home = join(dir, 'empty-home');
    await mkdir(home);

    await expect(stageClaudeHome({ home, target: join(dir, 'stage') })).resolves.toBeUndefined();
  });

  it('replaces a previous stage, so deleted rules disappear', async ({ tempDir: dir }) => {
    const home = join(dir, 'home');
    await mkdir(join(home, '.claude', 'rules'), { recursive: true });
    const target = join(dir, 'stage');
    await mkdir(join(target, '.claude', 'rules'), { recursive: true });
    await writeFile(join(target, '.claude', 'rules', 'old.md'), 'old');

    await stageClaudeHome({ home, target });

    await expect(readFile(join(target, '.claude', 'rules', 'old.md'))).rejects.toThrow();
  });

  it('lets two runs stage at the same time', async ({ tempDir: dir }) => {
    const home = join(dir, 'home');
    await mkdir(join(home, '.claude', 'rules'), { recursive: true });
    await writeFile(join(home, '.claude', 'rules', 'code.md'), 'rule');
    const target = join(dir, 'stage');

    await Promise.all(Array.from({ length: 8 }, () => stageClaudeHome({ home, target })));

    expect(await readFile(join(target, '.claude', 'rules', 'code.md'), 'utf8')).toBe('rule');
  });
});
