import { triageRuns } from '#/shared';

import { attentionLabel } from './attention-label.ts';
import type { RunRecord } from './types.ts';

type StuckRecord = Omit<RunRecord, 'allowedActions' | 'triage'>;

export interface BlockedIssue {
  readonly number: number;
  readonly blockers: readonly number[];
}

// An issue that waits on a blocker whose run needs a person.
export interface StuckChain {
  readonly issue: number;
  readonly blocker: number;
  readonly reason: string;
  readonly text: string;
}

const reasonOf = (run: StuckRecord) => {
  const label = attentionLabel(run);
  if (label === 'PR open: conflicts') {
    return 'conflicts with main';
  }
  return label === 'PR open: not merged' ? 'not merged' : (label ?? run.status);
};

// The blocked issues whose blocker is stuck, the blocker with the most issues behind it first.
export const stuckChains = ({
  blocked,
  records,
}: {
  blocked: readonly BlockedIssue[];
  records: readonly StuckRecord[];
}): readonly StuckChain[] => {
  const triage = triageRuns({ runs: records });
  const reasons = new Map(
    records.flatMap((run) =>
      run.issue !== null && triage.get(run.id)?.attention === true
        ? [[run.issue.number, reasonOf(run)] as const]
        : [],
    ),
  );
  const chains = blocked.flatMap(({ number, blockers }) =>
    blockers.flatMap((blocker) => {
      const reason = reasons.get(blocker);
      return reason === undefined
        ? []
        : [
            {
              issue: number,
              blocker,
              reason,
              text: `#${number} waits on #${blocker}, stuck: ${reason}`,
            },
          ];
    }),
  );
  const behind = (blocker: number) => chains.filter((chain) => chain.blocker === blocker).length;
  return chains.toSorted(
    (a, b) => behind(b.blocker) - behind(a.blocker) || a.blocker - b.blocker || a.issue - b.issue,
  );
};
