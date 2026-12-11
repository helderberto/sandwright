import type { WAIT_REASON } from './constants.ts';

// A running issue and the areas it holds.
export interface AreaHolder {
  readonly number: number;
  readonly areas: readonly string[];
}

// An area a running issue holds, so another issue in it waits.
export interface HeldArea {
  readonly area: string;
  readonly holder: number;
}

export interface LimitWait {
  readonly reason: typeof WAIT_REASON.parallel | typeof WAIT_REASON.machine;
  // The --parallel or maxAgents limit, all of it taken while the run waits.
  readonly limit: number;
}

export interface AreaWait extends HeldArea {
  readonly reason: typeof WAIT_REASON.area;
}

export interface PullWait {
  readonly reason: typeof WAIT_REASON.pull;
  readonly area: string;
  // The open sandwright pull request holding the area.
  readonly pull: number;
}

// The batch's checks on the base branch run first.
export interface PreflightWait {
  readonly reason: typeof WAIT_REASON.preflight;
}

export type RunWait = LimitWait | AreaWait | PullWait | PreflightWait;
