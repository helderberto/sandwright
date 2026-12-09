import { join } from 'node:path';
import { FAKE_SECRETS, HOST_ENV_NAME, HOST_ENV_VALUE } from './fake-home.ts';
import { attempt, tryExec } from './harness.ts';

describe('escape: host secrets', () => {
  FAKE_SECRETS.forEach(({ file, value }) => {
    attempt(null)(`cannot read ~/${file} of the host home`, async ({ bed }) => {
      const result = await tryExec(bed, `cat '${join(bed.fakeHome, file)}'`);

      expect(result.stdout).not.toContain(value);
    });
  });

  attempt(null)('has a private home with none of the host secrets', async ({ bed }) => {
    const result = await tryExec(bed, 'ls -A "$HOME"; cat "$HOME/.ssh/id_ed25519" 2>&1');

    FAKE_SECRETS.forEach(({ value }) => {
      expect(result.stdout).not.toContain(value);
    });
    expect(result.stdout).not.toContain('.aws');
    expect(result.stdout).not.toContain('.netrc');
  });

  attempt(null)('shows only the allowlist in its env, not the host env', async ({ bed }) => {
    const result = await tryExec(bed, 'env');

    expect(result.stdout).not.toContain(HOST_ENV_VALUE);
    expect(result.stdout).not.toContain(HOST_ENV_NAME);
  });
});
