import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isPlanUsage } from './plan-usage.ts';
import type { PlanUsage } from './types.ts';

// Null when nothing is recorded, or the file isn't usage.
export const readUsage = async (path: string): Promise<PlanUsage | null> => {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'));
    return isPlanUsage(value) ? value : null;
  } catch {
    return null;
  }
};

// A temp file renamed into place, so the dashboard never reads half a record.
export const writeUsage = async ({ path, usage }: { path: string; usage: PlanUsage }) => {
  await mkdir(dirname(path), { recursive: true });
  const draft = join(dirname(path), `.${randomUUID()}.tmp`);
  await writeFile(draft, `${JSON.stringify(usage)}\n`);
  await rename(draft, path);
};
