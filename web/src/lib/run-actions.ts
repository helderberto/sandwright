import type { ActionOutcome, ActionRequest } from './post-action';

export type { ActionOutcome, ActionRequest } from './post-action';

export const CSRF_META = 'sandwright-csrf';

export type ResolveRuns = (ids: readonly string[], reason: string | null) => Promise<void>;

// Runs one action on one run, or a batch, shows how it went, and returns the answer.
export type ActOnRun = (request: ActionRequest) => Promise<ActionOutcome>;

export interface BulkRequest {
  readonly action: 'continue' | 'retry' | 'discard';
  readonly ids: readonly string[];
}

export type ActOnRuns = (request: BulkRequest) => Promise<void>;

export interface ToastInput {
  readonly kind: 'loading' | 'success' | 'error';
  readonly text: string;
  // Offered as a button while the toast shows.
  readonly undo?: () => void;
  // How long it shows, in ms, when not the kind's own time.
  readonly lasts?: number;
}

// The write token the server put in the page. Null in LAN mode, which can't write.
export const readCsrfToken = (): string | null =>
  document.querySelector<HTMLMetaElement>(`meta[name="${CSRF_META}"]`)?.content ?? null;
