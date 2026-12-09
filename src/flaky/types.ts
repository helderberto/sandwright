import type { FlakyHow } from '#/shared';

// One run that saw a test flake.
export interface Sighting {
  readonly runId: string;
  readonly branch: string;
  readonly how: FlakyHow;
}

export interface FlakyEntry {
  readonly sightings: readonly Sighting[];
  // The open issue about it. Null until the third sighting opens one.
  readonly issue: number | null;
}

// A project's flaky test files, by path.
export type FlakyList = Readonly<Record<string, FlakyEntry>>;
