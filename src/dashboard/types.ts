import type { AccessEvent } from '#/access-log';
import type { ActionDeps } from '#/actions';
import type { DeviceFiles } from '#/devices';
import type { Readiness } from '#/doctor';
import type { PushSubscription } from '#/push';
import type { StoredReport } from '#/report';
import type { FollowUp } from '#/follow-ups';
import type { PullState } from '#/issues';
import type { HostStats } from './health.ts';
import type { MachineState } from './machine-state.ts';
import type { ProjectSetup } from './project-setup.ts';
import type { RemoteAccess } from './remote-gate.ts';

// What the dashboard asks of web push: the key a phone subscribes with, and where its subscription goes.
export interface PushControl {
  readonly publicKey: () => Promise<string>;
  readonly subscribe: (subscription: PushSubscription) => Promise<void>;
  readonly unsubscribe: (endpoint: string) => Promise<void>;
}

export interface DashboardOptions {
  readonly port: number;
  readonly runsDir: string;
  readonly logsDir: string;
  // Where stop requests go, for the run process to pick up.
  readonly controlDir: string;
  readonly distDir: string;
  readonly version: string;
  // The page build on disk, so an open page can tell a new one.
  readonly build?: () => Promise<string>;
  // The version in the package.json it started from, read again on each health check.
  readonly installedVersion?: () => Promise<string>;
  // When the server started and how busy its machine is, for the server panel.
  readonly startedAt?: number;
  readonly hostStats?: () => HostStats;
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
  readonly readReadiness?: () => Promise<Readiness>;
  // The agent cap and live watches, for the control rail.
  readonly readMachine?: () => Promise<MachineState>;
  // The morning reports kept on this machine, newest first.
  readonly readReports?: () => Promise<readonly StoredReport[]>;
  // Set when the machine can push the morning report to paired phones.
  readonly push?: PushControl;
  // Opens the pull request of a run you approve over its reviewer.
  readonly publishRun?: ActionDeps['publishRun'];
  // Opens the fix issue when you report a follow-up's check as failed.
  readonly openFix?: ActionDeps['openFix'];
  // The open hitl follow-ups across the projects, for Needs attention and the phone.
  readonly readFollowUps?: () => Promise<readonly ProjectFollowUp[]>;
  // Adds a repo from the page, as sandwright add does, and lists its first tasks.
  readonly setup?: ProjectSetup;
  // Each run's pull request state by its url, so a branch merged by any route shows as merged.
  readonly readPulls?: () => Promise<Readonly<Record<string, PullState>>>;
  // The urls of the pull requests that are green drafts, so their runs ask for a review.
  readonly readGreenDrafts?: () => Promise<readonly string[]>;
  // The urls of the closed issues, so a run whose issue closed leaves Needs attention.
  readonly readClosedIssues?: () => Promise<readonly string[]>;
}

export interface ProjectFollowUp extends Omit<FollowUp, 'comments' | 'pr' | 'original'> {
  readonly repo: string;
}

export interface Dashboard {
  readonly port: number;
  readonly close: () => Promise<void>;
}
