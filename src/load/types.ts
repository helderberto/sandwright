export interface LoadGate {
  // Work holds back while the 1-minute load average is above this.
  readonly maxLoad: number;
  readonly read: () => number;
  readonly intervalMs?: number;
}
