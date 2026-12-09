import { generateKeyPairSync } from 'node:crypto';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { VapidKeys } from './types.ts';

const read = async (file: string): Promise<VapidKeys | null> => {
  try {
    const value = JSON.parse(await readFile(file, 'utf8')) as Partial<VapidKeys> | null;
    return typeof value?.publicKey === 'string' && typeof value.privateJwk === 'object'
      ? { publicKey: value.publicKey, privateJwk: value.privateJwk }
      : null;
  } catch {
    return null;
  }
};

const generate = (): VapidKeys => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  return {
    publicKey: publicKey
      .export({ format: 'der', type: 'spki' })
      .subarray(-65)
      .toString('base64url'),
    privateJwk: privateKey.export({ format: 'jwk' }),
  };
};

// Made once, on first use, in the machine's state folder with mode 600. Nothing prints the private key.
export const loadVapidKeys = async (file: string): Promise<VapidKeys> => {
  const existing = await read(file);
  if (existing !== null) {
    return existing;
  }
  const keys = generate();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(keys)}\n`, { mode: 0o600 });
  await chmod(file, 0o600);
  return keys;
};
