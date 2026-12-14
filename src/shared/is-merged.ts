// The fields it reads, so the dashboard page's mirror of RunRecord fits too.
interface MergeFacts {
  readonly status: string;
  readonly batch: { readonly merge: boolean } | null;
  readonly revert?: object | null;
}

// The one rule for a merged run: it landed on main and was not reverted since.
export const isMerged = (run: MergeFacts): boolean =>
  run.status === 'done' && run.batch?.merge === true && (run.revert ?? null) === null;
