import type { RunRecord } from '#/run-view';

export type StatusTab = 'all' | 'running' | 'finished' | 'attention';

export type Pane = 'projects' | 'runs';

export type Overlay = 'help' | 'search' | 'picker' | 'note' | 'confirm' | null;

export type RunActionName = 'continue' | 'retry' | 'resolve' | 'stop' | 'discard';

// An action the view asked for on one run. The app performs it, then reports back.
export interface ActionRequest {
  readonly action: RunActionName;
  readonly runId: string;
  readonly note?: string;
}

export type ActionOutcome =
  { readonly ok: true; readonly message: string } | { readonly ok: false; readonly reason: string };

export interface Notice {
  readonly kind: 'info' | 'error';
  readonly text: string;
}

// What one read of the state folder gives the view.
export interface Snapshot {
  readonly runs: readonly RunRecord[];
  readonly maxAgents: number | null;
  readonly now: number;
}

// The selected run's log, as the rows the run pane shows.
export interface RunLog {
  readonly runId: string;
  readonly rows: readonly string[];
}

export interface ViewState extends Snapshot {
  readonly width: number;
  // The chosen repo. Null shows every project.
  readonly project: string | null;
  readonly tab: StatusTab;
  readonly runId: string | null;
  readonly focus: Pane;
  readonly overlay: Overlay;
  readonly query: string;
  readonly open: boolean;
  readonly quit: boolean;
  readonly log: RunLog | null;
  readonly follow: boolean;
  // The first log row in view.
  readonly logTop: number;
  // The note typed for continue.
  readonly note: string;
  // The action in flight. Null when none is.
  readonly pending: ActionRequest | null;
  readonly notice: Notice | null;
}

export type KeyEvent =
  | { readonly type: 'move'; readonly by: 1 | -1 }
  | { readonly type: 'open' }
  | { readonly type: 'focus' }
  | { readonly type: 'tab'; readonly tab: StatusTab }
  | { readonly type: 'search' }
  | { readonly type: 'erase' }
  | { readonly type: 'clearSearch' }
  | { readonly type: 'help' }
  | { readonly type: 'picker' }
  | { readonly type: 'close' }
  | { readonly type: 'follow' }
  | { readonly type: 'scroll'; readonly by: 1 | -1 }
  | { readonly type: 'act'; readonly action: RunActionName }
  | { readonly type: 'submit' }
  | { readonly type: 'next' }
  | { readonly type: 'quit' };

export type Scope = 'projects' | 'runs' | 'picker' | 'help' | 'search' | 'note' | 'confirm';

export type Layout = 'wide' | 'narrow';

interface Key {
  readonly name: string;
  readonly event: KeyEvent;
}

export interface KeyBinding {
  readonly label: string;
  readonly help: string;
  readonly scopes: readonly Scope[];
  // Only in this layout. Absent works in both.
  readonly layout?: Layout;
  // Only while a run is open.
  readonly openOnly?: true;
  readonly keys: readonly Key[];
}

export type ViewEvent =
  | KeyEvent
  | { readonly type: 'key'; readonly name: string }
  | { readonly type: 'tick'; readonly snapshot: Snapshot }
  | { readonly type: 'log'; readonly runId: string; readonly lines: readonly string[] }
  | { readonly type: 'resize'; readonly width: number }
  | { readonly type: 'acted'; readonly result: ActionOutcome };
