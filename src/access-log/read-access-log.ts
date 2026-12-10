import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { cleanEvent } from './clean-event.ts';
import { ACCESS_KINDS, ACCESS_REASONS, type AccessEvent } from './types.ts';

const EVENT = z.object({
  at: z.string(),
  kind: z.enum(ACCESS_KINDS),
  reason: z.enum(ACCESS_REASONS).optional(),
  login: z.string().optional(),
  peer: z.string().optional(),
  device: z.string().optional(),
});

const lines = (file: string) => {
  try {
    return readFileSync(file, 'utf8').split('\n');
  } catch {
    return [];
  }
};

const parse = (line: string): readonly AccessEvent[] => {
  try {
    const parsed = EVENT.safeParse(JSON.parse(line));
    return parsed.success ? [cleanEvent(parsed.data)] : [];
  } catch {
    return [];
  }
};

// The latest events, oldest first, across the file and the one it rotated to.
export const readAccessLog = ({
  file,
  limit,
}: {
  file: string;
  limit: number;
}): readonly AccessEvent[] => [...lines(`${file}.1`), ...lines(file)].flatMap(parse).slice(-limit);
