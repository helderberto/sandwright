import type { BUMPS } from "./constants.js";

export type Bump = (typeof BUMPS)[number];

export interface Release {
  readonly version: string;
  readonly notes: string;
  readonly changelog: string;
}
