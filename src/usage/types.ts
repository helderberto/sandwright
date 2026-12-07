export interface UsageWindow {
  readonly usedPercentage: number;
  readonly resetsAt: string;
}

// The Claude plan usage Claude Code last gave its status line. Only these numbers are kept.
export interface PlanUsage {
  readonly recordedAt: string;
  readonly fiveHour: UsageWindow | null;
  readonly sevenDay: UsageWindow | null;
}
