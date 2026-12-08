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
  | { readonly type: 'quit' };

export type ViewEvent =
  | KeyEvent
  | { readonly type: 'key'; readonly name: string }
  | { readonly type: 'tick'; readonly snapshot: Snapshot }
  | { readonly type: 'resize'; readonly width: number };
