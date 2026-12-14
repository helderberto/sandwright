import { z } from 'zod';
import { TIERS } from './constants.ts';
import type { PolicyState } from './types.ts';

const tier = z.enum(TIERS);

const glob = z
  .string()
  .min(1)
  .refine((value) => !value.startsWith('/') && !value.split('/').includes('..'), {
    message: 'must be a path inside the repo',
  });

const schema = z.strictObject({
  default: tier.default('auto'),
  paths: z.record(glob, tier),
});

const describeIssue = ({ path, message }: z.core.$ZodIssue) =>
  `${path.map(String).join('.') || 'policy'}: ${message}`;

// Never throws: a file it can't read is invalid, and invalid fails safe.
export const parsePolicy = (text: string): PolicyState => {
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success
      ? { kind: 'valid', policy: parsed.data }
      : { kind: 'invalid', error: parsed.error.issues.map(describeIssue).join('; ') };
  } catch (error) {
    return { kind: 'invalid', error: error instanceof Error ? error.message : String(error) };
  }
};
