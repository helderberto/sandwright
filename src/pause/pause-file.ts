import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { PROBE_EVERY_MS } from './constants.ts';
import type { Pause } from './types.ts';

const isStringOrNull = (value: unknown) => value === null || typeof value === 'string';

const isPause = (value: unknown): value is Pause =>
  typeof value === 'object' &&
  value !== null &&
  'since' in value &&
  'resetAt' in value &&
  'until' in value &&
  typeof value.since === 'string' &&
  isStringOrNull(value.resetAt) &&
  typeof value.until === 'string';

// Null when no pause is recorded, or the file isn't one.
export const readPause = async (path: string): Promise<Pause | null> => {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'));
    return isPause(value) ? value : null;
  } catch {
    return null;
  }
};

// A temp file renamed into place, so another batch never reads half a pause.
const writePause = async ({ path, pause }: { path: string; pause: Pause }) => {
  await mkdir(dirname(path), { recursive: true });
  const draft = join(dirname(path), `.${randomUUID()}.tmp`);
  await writeFile(draft, `${JSON.stringify(pause)}\n`);
  await rename(draft, path);
};

const later = (now: Date) => new Date(now.getTime() + PROBE_EVERY_MS).toISOString();

// Without a reset time, the pause holds for a while, then one run tries again.
export const recordPause = async ({
  path,
  resetAt,
  now,
}: {
  path: string;
  resetAt: string | null;
  now: Date;
}): Promise<Pause> => {
  const pause = { since: now.toISOString(), resetAt, until: resetAt ?? later(now) };
  await writePause({ path, pause });
  return pause;
};

const probeMarker = ({ path, until }: { path: string; until: string }) =>
  `${path}.probe-${Date.parse(until)}`;

// One run, across every batch, may try the agent once a pause with no reset time runs out.
// The others wait for the next window, or for the run to get through and clear the pause.
export const claimProbe = async ({
  path,
  pause,
  now,
}: {
  path: string;
  pause: Pause;
  now: Date;
}): Promise<boolean> => {
  try {
    await writeFile(probeMarker({ path, until: pause.until }), '', { flag: 'wx' });
  } catch {
    return false;
  }
  await writePause({ path, pause: { ...pause, until: later(now) } });
  return true;
};

// A run that started after the pause began got through, so the limit has reset.
export const clearPause = async ({ path, startedAt }: { path: string; startedAt: Date }) => {
  const pause = await readPause(path);
  if (pause === null || Date.parse(pause.since) >= startedAt.getTime()) {
    return;
  }
  const markers = (await readdir(dirname(path))).filter((name) =>
    name.startsWith(`${basename(path)}.probe-`),
  );
  await Promise.all(
    [path, ...markers.map((name) => join(dirname(path), name))].map((file) =>
      rm(file, { force: true }),
    ),
  );
};

// Every pause recorded on this machine, for sandwright status.
export const readPauses = async (dir: string): Promise<readonly Pause[]> => {
  const names = await readdir(dir).catch(() => []);
  const pauses = await Promise.all(
    names.filter((name) => name.endsWith('.json')).map((name) => readPause(join(dir, name))),
  );
  return pauses.filter((pause) => pause !== null);
};
