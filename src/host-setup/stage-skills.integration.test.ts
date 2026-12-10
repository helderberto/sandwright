import { it } from '#/test-support';
import { existsSync } from 'node:fs';
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { stageSkills } from './stage-skills.ts';

describe('stageSkills', () => {
  it('copies a git clone without its .git, following symlinks', async ({ tempDir: dir }) => {
    const source = join(dir, 'skills');
    await mkdir(join(source, '.git'), { recursive: true });
    await mkdir(join(source, 'skill'), { recursive: true });
    await writeFile(join(source, '.git', 'config'), 'secret');
    await writeFile(join(source, 'skill', 'SKILL.md'), 'skill');
    await writeFile(join(dir, 'outside.md'), 'linked');
    await symlink(join(dir, 'outside.md'), join(source, 'link.md'));
    const target = join(dir, 'stage', 'skills');

    await stageSkills({ source, target });

    expect(await readFile(join(target, 'skill', 'SKILL.md'), 'utf8')).toBe('skill');
    expect(await readFile(join(target, 'link.md'), 'utf8')).toBe('linked');
    expect(existsSync(join(target, '.git'))).toBe(false);
  });
});
