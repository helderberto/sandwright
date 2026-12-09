import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { bedIn } from './sandbox-bed.ts';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

const SCRIPT = '#!/bin/sh\necho agent-ran\n';

const execable = async ({ path, text }: { path: string; text: string }) => {
  await writeFile(path, text);
  await chmod(path, 0o755);
};

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'an agent installed under the home folder',
  () => {
    it('runs from the sandbox when its default install symlinks into a versions folder', async ({
      tempDir,
    }) => {
      const { job, home } = await bedIn(tempDir);
      const versions = join(home, '.local', 'share', 'claude', 'versions');
      await mkdir(versions, { recursive: true });
      await mkdir(join(home, '.local', 'bin'), { recursive: true });
      await execable({ path: join(versions, '1.0.0'), text: SCRIPT });
      await symlink(join(versions, '1.0.0'), join(home, '.local', 'bin', 'claude'));
      vi.stubEnv('PATH', `${join(home, '.local', 'bin')}:${process.env.PATH}`);
      const session = await sandwrightSandbox.create({ job, secrets: {} });
      try {
        const result = await session.exec('claude');

        expect(result.stdout).toBe('agent-ran\n');
      } finally {
        await session.close();
      }
    });
  },
);
