import type { RunRecord } from '#/run-view';

export type StatusTab = 'all' | 'running' | 'finished' | 'attention';

export type Pane = 'projects' | 'runs';

export type Overlay = 'help' | 'search' | 'picker' | null;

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
  | { readonly type: 'quit' };

export type ViewEvent =
  | KeyEvent
  | { readonly type: 'key'; readonly name: string }
  | { readonly type: 'tick'; readonly snapshot: Snapshot }
  | { readonly type: 'log'; readonly runId: string; readonly lines: readonly string[] }
  | { readonly type: 'resize'; readonly width: number };
