import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

// A missing or unreadable file means no report went out yet.
export const readLastSent = async (file: string): Promise<string | null> => {
  try {
    const value: unknown = JSON.parse(await readFile(file, 'utf8'));
    const lastSentAt = (value as { lastSentAt?: unknown } | null)?.lastSentAt;
    return typeof lastSentAt === 'string' ? lastSentAt : null;
  } catch {
    return null;
  }
};

export const writeLastSent = async ({ file, at }: { file: string; at: string }) => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ lastSentAt: at })}\n`);
};
