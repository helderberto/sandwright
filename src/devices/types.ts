import type { DEVICE_ACTIONS } from './constants.ts';

export interface Device {
  readonly id: string;
  readonly name: string;
  readonly tokenHash: string;
  readonly pairedAt: string;
  readonly lastSeenAt: string;
  readonly expiresAt: string;
  // Set on a session from remote access, which stays read-only. Absent for one paired on the LAN.
  readonly via?: 'remote';
  // The identity the tunnel verified at pairing. The session works only for that identity.
  readonly login?: string;
}

export type DeviceActionName = (typeof DEVICE_ACTIONS)[number];

// An action a paired device took on a run, for the run's history.
export interface DeviceAction {
  readonly runId: string;
  readonly action: DeviceActionName;
  readonly device: string;
  readonly at: string;
}

export interface PairingWindow {
  readonly codeHash: string;
  readonly expiresAt: string;
  readonly wrongTries: number;
}

export interface DeviceFiles {
  readonly devicesFile: string;
  readonly pairingFile: string;
}

export type PairOutcome = 'paired' | 'wrong' | 'closed';
