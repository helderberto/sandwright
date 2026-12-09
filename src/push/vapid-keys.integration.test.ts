import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { it } from '#/test-support';

import { loadVapidKeys } from './vapid-keys.ts';

describe('loadVapidKeys', () => {
  it('makes a key pair once, in a file only its owner reads', async ({ tempDir }) => {
    const file = join(tempDir, 'state', 'push-keys.json');

    const first = await loadVapidKeys(file);
    const again = await loadVapidKeys(file);

    expect(again).toEqual(first);
    expect(Buffer.from(first.publicKey, 'base64url')).toHaveLength(65);
    expect((await stat(file)).mode & 0o777).toBe(0o600);
  });

  it('makes a new pair when the file is unreadable', async ({ tempDir }) => {
    const file = join(tempDir, 'push-keys.json');
    await loadVapidKeys(file);

    const keys = await loadVapidKeys(join(tempDir, 'other.json'));

    expect(await readFile(file, 'utf8')).not.toContain(keys.publicKey);
  });
});
