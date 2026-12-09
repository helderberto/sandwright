import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import type { Device, PairingWindow } from './types.ts';

// Synchronous on purpose: a read, check and write can't interleave with another request's.

const DEVICES = z.object({
  devices: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      tokenHash: z.string(),
      pairedAt: z.string(),
      lastSeenAt: z.string(),
      expiresAt: z.string(),
      via: z.literal('remote').optional(),
      login: z.string().optional(),
    }),
  ),
});

const WINDOW = z.object({ codeHash: z.string(), expiresAt: z.string(), wrongTries: z.number() });

export const readJson = (path: string): unknown => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
};

// A temp file renamed into place, readable by its owner only: it holds hashes of secrets.
export const writeJson = ({ path, value }: { path: string; value: unknown }) => {
  mkdirSync(dirname(path), { recursive: true });
  const draft = join(dirname(path), `.${randomUUID()}.tmp`);
  writeFileSync(draft, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  renameSync(draft, path);
};

export const readDevices = (path: string): readonly Device[] =>
  DEVICES.safeParse(readJson(path)).data?.devices ?? [];

export const writeDevices = ({ path, devices }: { path: string; devices: readonly Device[] }) =>
  writeJson({ path, value: { devices } });

export const readPairing = (path: string): PairingWindow | null =>
  WINDOW.safeParse(readJson(path)).data ?? null;

export const writePairing = ({ path, window }: { path: string; window: PairingWindow }) =>
  writeJson({ path, value: window });

export const clearPairing = (path: string) => rmSync(path, { force: true });
