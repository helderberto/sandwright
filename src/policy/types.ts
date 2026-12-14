import type { TIERS } from './constants.ts';

export type Tier = (typeof TIERS)[number];

export interface Policy {
  readonly default: Tier;
  readonly paths: Readonly<Record<string, Tier>>;
}

// missing: no file, so today's behaviour. invalid: fail safe, every path is review.
export type PolicyState =
  | { readonly kind: 'missing' }
  | { readonly kind: 'invalid'; readonly error: string }
  | { readonly kind: 'valid'; readonly policy: Policy };
