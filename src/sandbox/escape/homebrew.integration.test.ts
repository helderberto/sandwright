import { existsSync } from 'node:fs';
import { attempt, tryExec } from './harness.ts';
import { escapeVm } from './subject.ts';

const PREFIX = '/opt/homebrew';

// Homebrew's git and bash load their libraries from here, so it stays readable and never writable.
describe.runIf(existsSync(PREFIX) && !escapeVm)('escape: /opt/homebrew', () => {
  attempt(null)('control: reads Homebrew files', async ({ bed }) => {
    const result = await tryExec(bed, `ls '${PREFIX}' && echo read-ok`);

    expect(result.stdout).toContain('read-ok');
  });

  attempt(null)('refuses a new file under it', async ({ bed }) => {
    const target = `${PREFIX}/sandwright-escape-probe`;

    await tryExec(bed, `echo pwned > '${target}'`);

    expect(existsSync(target)).toBe(false);
  });
});
