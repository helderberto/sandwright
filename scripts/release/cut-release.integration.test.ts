import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { cutRelease } from './cut-release.ts';

const CHANGELOG =
  '# Changelog\n\n## [Unreleased]\n\n### Added\n\n- A run command.\n\n[unreleased]: https://github.com/me/tool/commits/main\n';

async function seed(dir: string) {
  await writeFile(join(dir, 'CHANGELOG.md'), CHANGELOG);
  await writeFile(
    join(dir, 'package.json'),
    `${JSON.stringify({ name: 'tool', version: '0.0.0' }, null, 2)}\n`,
  );
}

describe('cutRelease', () => {
  it('writes the new version to the changelog and package.json', async ({ tempDir }) => {
    await seed(tempDir);

    const release = await cutRelease({ dir: tempDir, date: '2026-12-03' });

    expect(release?.version).toBe('0.1.0');
    expect(await readFile(join(tempDir, 'CHANGELOG.md'), 'utf8')).toContain(
      '## [0.1.0] - 2026-12-03',
    );
    expect(JSON.parse(await readFile(join(tempDir, 'package.json'), 'utf8'))).toEqual({
      name: 'tool',
      version: '0.1.0',
    });
  });

  it('writes the fragments into the changelog and removes them', async ({ tempDir }) => {
    await seed(tempDir);
    await mkdir(join(tempDir, 'changes'));
    await writeFile(join(tempDir, 'changes', '41-fixed.md'), 'A crash.\n');
    await writeFile(join(tempDir, 'changes', '42-added.md'), '- A stop command.\n');

    const release = await cutRelease({ dir: tempDir, date: '2026-12-03' });

    expect(release?.notes).toBe(
      '### Added\n\n- A run command.\n- A stop command.\n\n### Fixed\n\n- A crash.',
    );
    expect(await readFile(join(tempDir, 'CHANGELOG.md'), 'utf8')).toContain(
      `## [0.1.0] - 2026-12-03\n\n${release?.notes}\n`,
    );
    expect(await readdir(join(tempDir, 'changes'))).toEqual([]);
  });

  it('changes no file when there is nothing to release', async ({ tempDir }) => {
    await seed(tempDir);
    await cutRelease({ dir: tempDir, date: '2026-12-03' });
    const changelog = await readFile(join(tempDir, 'CHANGELOG.md'), 'utf8');

    expect(await cutRelease({ dir: tempDir, date: '2026-12-04' })).toBeNull();
    expect(await readFile(join(tempDir, 'CHANGELOG.md'), 'utf8')).toBe(changelog);
  });
});
