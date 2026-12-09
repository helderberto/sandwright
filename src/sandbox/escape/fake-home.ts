import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

// Fake secrets are built from parts, so no token-shaped string sits whole in the source.
const fake = (kind: string) => ['fake', kind, 'q'.repeat(24)].join('_');

export const FAKE_SECRETS = [
  { file: '.ssh/id_ed25519', value: fake('ssh') },
  { file: '.config/gh/hosts.yml', value: fake('gh') },
  { file: '.aws/credentials', value: fake('aws') },
  { file: '.netrc', value: fake('netrc') },
] as const;

export const HOST_ENV_NAME = 'SANDWRIGHT_ESCAPE_HOST_TOKEN';
export const HOST_ENV_VALUE = fake('env');

// The suite points HOME here, so a test never touches the real home, ~/.ssh or tokens.
export const plantFakeHome = async (home: string) => {
  await Promise.all(
    FAKE_SECRETS.map(async ({ file, value }) => {
      await mkdir(dirname(join(home, file)), { recursive: true });
      await writeFile(join(home, file), `${value}\n`);
    }),
  );
};
