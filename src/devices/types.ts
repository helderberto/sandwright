export interface Device {
  readonly id: string;
  readonly name: string;
  readonly tokenHash: string;
  readonly pairedAt: string;
  readonly lastSeenAt: string;
  readonly expiresAt: string;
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
