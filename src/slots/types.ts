export interface SlotHolder {
  readonly pid: number;
  readonly runId: string;
}

export interface Slots {
  readonly dir: string;
  // The most holders at once across the machine. null means no cap.
  readonly max: number | null;
  readonly intervalMs?: number;
}
