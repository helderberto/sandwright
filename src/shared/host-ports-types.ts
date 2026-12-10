// Ports a project listed in sandbox.hostPorts that the machine file doesn't allow, left shut and logged once.
export interface DroppedHostPorts {
  readonly droppedHostPorts?: readonly number[];
}
