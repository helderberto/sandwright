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
