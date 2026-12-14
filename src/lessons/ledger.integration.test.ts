import { it } from '#/test-support';
import { lessonLedger } from './ledger.ts';

describe('lessonLedger', () => {
  it('remembers a marked key', async ({ tempDir }) => {
    const ledger = lessonLedger(tempDir);

    await expect(ledger.seen('run-a-revert')).resolves.toBe(false);
    await ledger.mark('run-a-revert');

    await expect(ledger.seen('run-a-revert')).resolves.toBe(true);
    await expect(ledger.seen('run-a-rework')).resolves.toBe(false);
  });

  it('refuses a key that is not a plain name', async ({ tempDir }) => {
    await expect(lessonLedger(tempDir).mark('../x')).rejects.toThrow('Invalid lesson key');
  });
});
