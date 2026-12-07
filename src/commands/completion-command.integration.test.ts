import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeRunRecord } from '#/run-state';
import { shortRunId } from '#/shared';
import { it, runRecord } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const ID = 'sandwright-42-sort-20261205-1130';

const completion = ({ home, args }: { home: string; args: readonly string[] }) =>
  spawnSync(process.execPath, [cli, 'completion', ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, NODE_OPTIONS: '' },
  });

describe('sandwright completion', () => {
  it('lists the short ids of the runs in the state folder', async ({ tempDir }) => {
    await writeRunRecord({
      dir: join(tempDir, '.local', 'state', 'sandwright', 'runs'),
      record: runRecord({ id: ID, queuedAt: new Date().toISOString() }),
    });

    const result = completion({ home: tempDir, args: ['--run-ids'] });

    expect(result).toMatchObject({ status: 0, stdout: `${shortRunId(ID)}\n` });
  });

  it.for(['bash', 'zsh', 'fish'])(
    'prints a %s script with every command and flag',
    (shell, { tempDir }) => {
      const result = completion({ home: tempDir, args: [shell] });

      expect(result.status).toBe(0);
      expect(result.stdout).toContain('triage');
      expect(result.stdout).toMatch(/dry-run/);
      expect(result.stdout).toContain('sandwright completion --run-ids');
    },
  );
});
