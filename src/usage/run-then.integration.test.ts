import { it } from '#/test-support';
import { runThen } from './run-then.ts';

describe('runThen', () => {
  it('runs the command in a shell with stdin, giving its output', async () => {
    await expect(runThen({ command: 'tr a-z A-Z | cat', stdin: 'status\n' })).resolves.toBe(
      'STATUS\n',
    );
  });

  it('gives the output of a command that exits without reading stdin', async () => {
    await expect(runThen({ command: 'echo ignored', stdin: 'x'.repeat(1 << 20) })).resolves.toBe(
      'ignored\n',
    );
  });

  it('gives the output of a command that fails', async () => {
    await expect(runThen({ command: 'echo partial; exit 3', stdin: '' })).resolves.toBe(
      'partial\n',
    );
  });
});
