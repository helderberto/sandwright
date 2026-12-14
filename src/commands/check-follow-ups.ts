import type { Exec } from '#/exec';
import { handleFollowUps } from '#/follow-ups';
import type { LabelNames } from '#/labels';
import { checkReplies } from './reply-runs.ts';
import { revertById } from './revert-command.ts';

// Each check of a watch: replies continue blocked runs, and follow-ups get their replies acted on.
export const checkIssues =
  ({ gh, labels }: { gh: Exec; labels: LabelNames }) =>
  async () => {
    const continued = await checkReplies({ gh, labels })();
    await checkFollowUps({ gh, labels })();
    return continued;
  };

// Each check, the follow-ups get the person's replies acted on. No issue starts a run from here.
export const checkFollowUps =
  ({ gh, labels }: { gh: Exec; labels: LabelNames }) =>
  async (): Promise<readonly number[]> => {
    await handleFollowUps({
      gh,
      labels,
      revert: revertById,
      log: () => undefined,
      warn: console.warn,
    });
    return [];
  };
