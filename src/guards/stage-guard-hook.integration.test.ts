import { it } from '#/test-support';
import { spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { guardHookPath } from './guard-settings.ts';
import { stageGuardHook } from './stage-guard-hook.ts';

describe('stageGuardHook', () => {
  it('stages a hook that runs on its own, without the tests', async ({ tempDir }) => {
    await stageGuardHook(tempDir);

    const result = spawnSync(process.execPath, [guardHookPath(tempDir)], {
      input: JSON.stringify({
        tool_name: 'Bash',
        cwd: '/w',
        tool_input: { command: 'gh pr list' },
      }),
      encoding: 'utf8',
    });

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('`gh`');
    const staged = await readdir(join(tempDir, '.sandwright-guard', 'src', 'guards'));
    expect(staged).toContain('hook.ts');
    expect(staged.filter((name) => name.endsWith('.test.ts'))).toEqual([]);
  });
});
