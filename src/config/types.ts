import type { Chore } from '#/chores';
import type { LabelNames } from '#/labels';
import type { NotesMode } from '#/notes';
import type { EvidenceConfig, RemoteConfig, RunDefaults } from '#/shared';
import type { DASHBOARD_THEMES } from './constants.ts';
import type { SettingsLayer } from './settings-types.ts';

export interface DashboardConfig {
  // The palette for devices that haven't chosen one. Unset means sand.
  readonly theme?: (typeof DASHBOARD_THEMES)[number];
}

export interface ReportConfig {
  // The local time of day the morning report goes out, such as "08:00".
  readonly at: string;
  // Also comment the report on one pinned issue per project, updated each day. Unset means no.
  readonly github?: boolean;
}

export interface MachineConfig {
  // The morning report. Unset means none.
  readonly report?: ReportConfig;
  readonly skillsDir?: string;
  // Keep the machine from sleeping while a batch runs. Unset means yes.
  readonly keepAwake?: boolean;
  // What the dashboard's header calls this machine, such as laptop or server. Unset means the hostname.
  readonly machineName?: string;
  readonly dashboard?: DashboardConfig;
  // The most agents running at once across every batch on the machine. Unset means no cap.
  readonly maxAgents?: number;
  // The most runs executing their full checks at once across the machine. Unset means 1.
  readonly maxChecks?: number;
  // A run holds back its agent and checks while the 1-minute load average is above this. Unset means the cores.
  readonly maxLoad?: number;
  // The workers each check may start, set as env vars for the common test runners. Unset means the cores split between maxChecks.
  readonly checkWorkers?: number;
  // The projects sandwright watch covers, in the machine file only.
  readonly projects?: readonly WatchedProject[];
  // Reach the dashboard from anywhere, behind a tunnel's login. Unset means this machine and the LAN only.
  readonly remote?: RemoteConfig;
  // The host loopback ports a project may open with its own sandbox.hostPorts. Unset means none.
  readonly hostPorts?: readonly number[];
  // Whether runs on macOS may use the VM mode: true lets a project ask for it, "always" runs every project in it.
  readonly vm?: boolean | 'always';
  readonly defaults: Partial<RunDefaults>;
  // The settings this file sets, by dotted key. See settings-schema.ts.
  readonly settings?: SettingsLayer;
}

export interface WatchedProject {
  readonly repo: string;
  // Null means no daily cap, or the run defaults' parallel.
  readonly dailyBudgetMs: number | null;
  readonly parallel: number | null;
}

export interface ProjectConfig {
  readonly setup: readonly string[];
  // Host commands around each run, with SANDWRIGHT_RUN_ID, _SLOT and _PORT_BASE in their env.
  readonly beforeRun: readonly string[];
  readonly afterRun: readonly string[];
  // null until loaded, when the config sets none: then the project's default checks.
  readonly checks: readonly string[] | null;
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly defaults: Partial<RunDefaults>;
  readonly triage: TriageConfig;
  // After the checks pass, the run's new tests must fail on the default branch's code.
  readonly failFirst: boolean;
  readonly testFiles: readonly string[];
  // Runs test files given as {files}. Null until loaded, then the project's test script, if any.
  readonly testCommand: string | null;
  // Where sandwright posts a run's notes: the issue and the pull request, the pull request only, or nowhere.
  readonly notes: NotesMode;
  // The name each label role has in this repo.
  readonly labels: LabelNames;
  // A run that touches one of these, with criteria only a person can check, opens its PR as a draft.
  readonly holdPaths?: readonly string[];
  // Briefs sandwright watch runs on a schedule, each at most once per period.
  readonly schedules?: readonly Chore[];
  // Host loopback ports a run's commands may reach, such as a local Postgres. Absent means none.
  readonly hostPorts?: readonly number[];
  // A command that photographs the changed pages, run in the sandbox after the checks pass.
  readonly evidence?: EvidenceConfig;
  // The project asks to run in the VM mode on macOS. The machine file decides.
  readonly vm?: boolean;
  // The settings this file sets, by dotted key. See settings-schema.ts.
  readonly settings?: SettingsLayer;
}

export interface TriageConfig {
  // Besides the repo owner, the logins whose issues triage may label.
  readonly trustedAuthors: readonly string[];
}

export interface LoadedConfig {
  readonly machine: MachineConfig;
  readonly project: ProjectConfig;
}
