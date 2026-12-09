import type { AccessEvent } from '#/access-log';
import type { ActionDeps } from '#/actions';
import type { DeviceFiles } from '#/devices';
import type { FollowUp } from '#/follow-ups';
import type { MachineState } from './machine-state.ts';
import type { RemoteAccess } from './remote-gate.ts';

export interface DashboardOptions {
  readonly port: number;
  readonly runsDir: string;
  readonly logsDir: string;
  // Where stop requests go, for the run process to pick up.
  readonly controlDir: string;
  readonly distDir: string;
  readonly version: string;
  // The version in the package.json it started from, read again on each health check.
  readonly installedVersion?: () => Promise<string>;
  readonly pollMs?: number;
  readonly pingMs?: number;
  // Set by --lan: listen on every interface. Other devices need a session, from pairing.
  readonly lan?: { readonly hostnames: readonly string[]; readonly devices: DeviceFiles } | null;
  // Set by --remote: reachable from anywhere, but only by a verified identity on the allow list. Loopback only.
  readonly remote?: RemoteAccess | null;
  // Told of each refused remote request, pairing and revocation. Never given a token or header value.
  readonly accessLog?: (event: AccessEvent) => void;
  readonly now?: () => number;
  // The agent's secret values sandwright knows for these repos, only ever to mask them.
  readonly readSecrets?: (repos: readonly string[]) => readonly string[];
  // The agent cap and live watches, for the control rail.
  readonly readMachine?: () => Promise<MachineState>;
  // Opens the pull request of a run you approve over its reviewer.
  readonly publishRun?: ActionDeps['publishRun'];
  // Opens the fix issue when you report a follow-up's check as failed.
  readonly openFix?: ActionDeps['openFix'];
  // The open hitl follow-ups across the projects, for Needs attention and the phone.
  readonly readFollowUps?: () => Promise<readonly ProjectFollowUp[]>;
}

export interface ProjectFollowUp extends Omit<FollowUp, 'comments' | 'pr' | 'original'> {
  readonly repo: string;
}

export interface Dashboard {
  readonly port: number;
  readonly close: () => Promise<void>;
}
