import type { BUMPS, SECTION_BUMPS } from './constants.ts';

export type Bump = (typeof BUMPS)[number];

export type Section = keyof typeof SECTION_BUMPS;

export interface Fragment {
  readonly section: Section;
  readonly text: string;
}

export interface Release {
  readonly version: string;
  readonly notes: string;
  readonly changelog: string;
}
