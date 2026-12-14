import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Readiness, ReadyCheck } from './types.ts';

const isCheck = (value: unknown): value is ReadyCheck => {
  const check = value as Partial<Record<keyof ReadyCheck, unknown>> | null;
  return typeof check?.name === 'string' && check.ok === false && typeof check.reason === 'string';
};

// The checks failing at the last poll. A missing or unreadable file means none.
export const readFailingChecks = async (file: string): Promise<readonly ReadyCheck[]> => {
  try {
    const value = JSON.parse(await readFile(file, 'utf8')) as { failing?: unknown } | null;
    return Array.isArray(value?.failing) ? value.failing.filter(isCheck) : [];
  } catch {
    return [];
  }
};

// Records the failing checks, then alerts for those that were not failing at the last poll.
// The file outlives the process, so a restart does not alert again. A failed alert is not retried.
export const settleReadiness = async ({
  readiness,
  file,
  alert,
}: {
  readiness: Readiness;
  file: string;
  alert: (started: readonly ReadyCheck[]) => Promise<void>;
}) => {
  const before = (await readFailingChecks(file)).map(({ name }) => name);
  const failing = readiness.checks.filter(({ ok }) => !ok);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ failing })}\n`);
  const started = failing.filter(({ name }) => !before.includes(name));
  if (started.length > 0) {
    await alert(started);
  }
};
