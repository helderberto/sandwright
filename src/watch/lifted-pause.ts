import type { WatchState } from './types.ts';

// The state at a check. When a pause just lifted, the machine is fixed: the machine stops it
// counted no longer count, so an issue that used up its retries gets them again.
export const liftedPause = <R>({
  state,
  held,
}: {
  state: WatchState<R>;
  held: boolean;
}): WatchState<R> =>
  state.held && !held
    ? { ...state, held, attempts: state.attempts.filter(({ machine }) => machine !== true) }
    : { ...state, held };
