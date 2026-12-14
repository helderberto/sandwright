import type { Exec } from '#/exec';
import { closeFixMain, openFixMain } from '#/issues';
import type { LabelNames } from '#/labels';
import type { PreflightResult } from './preflight.ts';

export interface FixMainTracker {
  readonly red: (input: {
    failure: { command: string; output: string };
    sha: string;
  }) => Promise<void>;
  readonly green: () => Promise<void>;
}

// Opens and closes the fix-main issue. GitHub being down never fails a run, so errors are dropped.
export const fixMainTracker = ({
  gh,
  labels,
  secrets,
}: {
  gh: Exec;
  labels: LabelNames;
  secrets: readonly string[];
}): FixMainTracker => ({
  red: ({ failure, sha }) =>
    openFixMain({ gh, labels, red: { failure, sha, secrets } }).catch(() => {}),
  green: () => closeFixMain({ gh }).catch(() => {}),
});

// A red base branch opens the fix-main issue, a green one closes it. A stopped preflight says nothing.
export const trackPreflight = ({
  preflight,
  tools,
  labels,
  secrets,
}: {
  preflight: (() => Promise<PreflightResult>) | null;
  tools: { gh: Exec; git: Exec };
  labels: LabelNames;
  secrets: Readonly<Record<string, string>>;
}) => {
  const tracker = fixMainTracker({ gh: tools.gh, labels, secrets: Object.values(secrets) });
  return preflight === null
    ? null
    : async () => {
        const result = await preflight();
        if (result.passed) {
          await tracker.green();
        } else if (!('aborted' in result)) {
          const sha = (await tools.git(['rev-parse', 'HEAD'])).trim();
          await tracker.red({ failure: result.failure, sha });
        }
        return result;
      };
};
