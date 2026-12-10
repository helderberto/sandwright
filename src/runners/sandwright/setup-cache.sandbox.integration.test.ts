import { readFile } from 'node:fs/promises';
import { it } from '#/test-support';
import { bedIn } from './sandbox-bed.ts';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'what setup installs in the sandbox',
  () => {
    it('stays under GOPATH for the checks, and setup is logged', async ({ tempDir }) => {
      const { job } = await bedIn(tempDir);
      const withSetup = {
        ...job,
        setup: ['mkdir -p "$GOPATH/pkg" && echo cached > "$GOPATH/pkg/dep"', 'echo downloaded'],
      };
      const session = await sandwrightSandbox.create({ job: withSetup, secrets: {} });
      try {
        const read = await session.exec('cat "$GOPATH/pkg/dep"');

        expect(read.stdout).toBe('cached\n');
      } finally {
        await session.close();
      }
      const log = await readFile(job.logPath, 'utf8');
      expect(log).toContain('sandwright: setup: mkdir -p "$GOPATH/pkg"');
      expect(log).toContain('downloaded');
      expect(log).toContain('sandwright: exit 0: setup');
    });

    it('is logged with its output when it fails', async ({ tempDir }) => {
      const { job } = await bedIn(tempDir);

      await expect(
        sandwrightSandbox.create({
          job: { ...job, setup: ['echo no-network >&2; exit 4'] },
          secrets: {},
        }),
      ).rejects.toThrow('Setup failed (exit 4)');

      const log = await readFile(job.logPath, 'utf8');
      expect(log).toContain('no-network');
      expect(log).toContain('sandwright: exit 4: setup');
    });
  },
);
