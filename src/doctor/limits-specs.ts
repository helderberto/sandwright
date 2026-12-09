import { SANDBOX, type SandboxKind } from '#/shared';
import { checkLimits } from './check-limits.ts';
import type { CheckResult, DoctorDeps, DoctorFacts } from './types.ts';

interface LimitsSpec {
  readonly id: string;
  readonly label: string;
  readonly optional: boolean;
  readonly run: () => Promise<CheckResult>;
}

// Only sandwright's own sandbox has run limits.
export const limitsSpecs = ({
  sandbox,
  deps,
  facts,
}: {
  sandbox: SandboxKind;
  deps: DoctorDeps;
  facts: DoctorFacts;
}): readonly LimitsSpec[] =>
  sandbox === SANDBOX.sandwright
    ? [
        {
          id: 'limits',
          label: 'Run limits',
          optional: true,
          run: () => checkLimits({ ...deps, platform: facts.platform, uid: facts.uid }),
        },
      ]
    : [];
