import type { Settings } from './settings.ts';

// Ports a project listed in sandbox.hostPorts that the machine file doesn't allow, left shut and logged once.
export interface DroppedHostPorts {
  readonly droppedHostPorts?: readonly number[];
}

// Whether the run's commands use the VM mode on macOS, and whether the project asked for it
// without the machine file allowing it.
export interface VmChoice {
  readonly vm?: boolean;
  readonly droppedVm?: boolean;
}

// What the machine file's network ceiling dropped from a project's config: hosts it listed, and an
// `observe` mode it asked for. Both are ignored and logged once.
export interface DroppedNetwork {
  readonly droppedNetworkHosts?: readonly string[];
  readonly droppedNetworkMode?: boolean;
}

// Mach names a project listed in sandbox.mach that the machine file doesn't allow, left shut and logged once.
export interface DroppedMach {
  readonly droppedMach?: Settings['sandbox']['mach'];
}

// The Mach services a run's commands may register or look up on macOS, from sandbox.mach. Absent means none.
export interface MachNames {
  readonly mach?: Settings['sandbox']['mach'];
}
