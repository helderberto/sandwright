export type DeviceActionName = 'continue' | 'retry' | 'resolve' | 'stop';

// An action a paired device took on a run.
export interface DeviceAction {
  readonly runId: string;
  readonly action: DeviceActionName;
  readonly device: string;
  readonly at: string;
}
