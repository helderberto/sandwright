import type { TrackPass, TrackPassEnd, TrackReview } from '#/shared';
import type { GuardedChange } from '#/merge';
import type { FlakyTest } from '#/shared';
import type { CheckSession, HandoffState, Pass, TestOnBase } from './types.ts';

export const TASK = 'Add a Development section to the README. Print <promise>COMPLETE</promise>.';

// Tracks nothing: for tests about what a pass does, not how it's recorded.
export const trackPass: TrackPass = async (_, work) => work();

export const trackReview: TrackReview = async (work) => work();

export const trackPassEnd: TrackPassEnd = async () => {};

// A sandbox that answers each agent pass, each check and each review from a script, in order.
export const scriptedSession = ({
  passes,
  checks,
  diffs = [],
  reviews = [],
  failFirsts = [],
  handoffs = [],
  flakies = [],
  guarded = [],
  onBase = [],
}: {
  passes: readonly Pass[];
  checks: readonly { exitCode: number; output: string }[];
  diffs?: readonly string[];
  reviews?: readonly string[];
  failFirsts?: readonly (readonly TestOnBase[])[];
  handoffs?: readonly HandoffState[];
  // What each failed check's rerun finds, in order. Null means the failure is the branch's.
  flakies?: readonly (readonly FlakyTest[] | null)[];
  // What each pass's guard check finds, in order. Null, or none left, means the pass is clean.
  guarded?: readonly (GuardedChange | null)[];
  // What each failed check's run on the base commit finds, in order. True means it fails there too.
  onBase?: readonly boolean[];
}) => {
  const run = passes.reduce(
    (fn, pass) => fn.mockResolvedValueOnce(pass),
    vi.fn<CheckSession['run']>().mockRejectedValue(new Error('no more passes scripted')),
  );
  const exec = checks.reduce(
    (fn, check) => fn.mockResolvedValueOnce(check),
    vi.fn<CheckSession['exec']>().mockRejectedValue(new Error('no more checks scripted')),
  );
  const diff = diffs.reduce(
    (fn, text) => fn.mockResolvedValueOnce(text),
    vi.fn<CheckSession['diff']>().mockResolvedValue(''),
  );
  const review = reviews.reduce(
    (fn, text) => fn.mockResolvedValueOnce(text),
    vi.fn<CheckSession['review']>().mockRejectedValue(new Error('no more reviews scripted')),
  );
  const failFirst = failFirsts.reduce(
    (fn, tests) => fn.mockResolvedValueOnce(tests),
    vi.fn<CheckSession['failFirst']>().mockResolvedValue([]),
  );
  const handoff = handoffs.reduce(
    (fn, state) => fn.mockResolvedValueOnce(state),
    vi.fn<CheckSession['handoff']>().mockResolvedValue({ note: '', log: '', status: '' }),
  );
  const flaky = flakies.reduce(
    (fn, tests) => fn.mockResolvedValueOnce(tests),
    vi.fn<CheckSession['flaky']>().mockResolvedValue(null),
  );
  const guard = guarded.reduce(
    (fn, change) => fn.mockResolvedValueOnce(change),
    vi.fn<CheckSession['guarded']>().mockResolvedValue(null),
  );
  const failsOnBase = onBase.reduce(
    (fn, fails) => fn.mockResolvedValueOnce(fails),
    vi.fn<CheckSession['failsOnBase']>().mockResolvedValue(false),
  );
  const dropNote = vi.fn<CheckSession['dropNote']>().mockResolvedValue();
  const turn = async <T>(work: () => Promise<T>) => work();
  return {
    run,
    exec,
    turn,
    diff,
    review,
    failFirst,
    handoff,
    dropNote,
    flaky,
    guarded: guard,
    failsOnBase,
  };
};
