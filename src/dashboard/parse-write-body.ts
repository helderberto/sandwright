import { z } from 'zod';
import { NOTE_CAP } from '#/actions';
import { ITERATIONS_MAX, REASON_MAX_LENGTH } from './constants.ts';
import type { WriteAction } from './route.ts';

const SCHEMAS = {
  resolve: z.strictObject({
    reason: z
      .string()
      .max(REASON_MAX_LENGTH)
      .nullable()
      .optional()
      .transform((reason) => reason?.trim() || null),
  }),
  unresolve: z.strictObject({}),
  approve: z.strictObject({}),
  ready: z.strictObject({}),
  close: z.strictObject({}),
  stop: z.strictObject({}),
  stopBatch: z.strictObject({}),
  retry: z.strictObject({}),
  continue: z.strictObject({
    iterations: z.number().int().min(1).max(ITERATIONS_MAX).optional(),
    note: z.string().optional(),
  }),
  fail: z.strictObject({ note: z.string().max(NOTE_CAP).optional() }),
  discard: z.strictObject({ confirm: z.boolean().default(false) }),
} as const;

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

// The options an action takes, or null for anything else: unknown keys included.
export const parseWriteBody = ({ action, text }: { action: WriteAction; text: string }) => {
  const parsed = SCHEMAS[action].safeParse(parseJson(text));
  return parsed.success ? parsed.data : null;
};
