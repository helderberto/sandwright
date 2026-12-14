import type { Exec } from '#/exec';
import { handleFollowUps } from '#/follow-ups';
import type { LabelNames } from '#/labels';
import { errorMessage } from '#/shared';
import { checkReplies } from './reply-runs.ts';
import { revertById } from './revert-command.ts';

// Each check of a watch: replies continue blocked runs, follow-ups get their replies acted on, and
// finished runs feed the lessons memory.
export const checkIssues =
  ({ gh, labels, learn }: { gh: Exec; labels: LabelNames; learn?: () => Promise<void> }) =>
  async () => {
    const continued = await checkReplies({ gh, labels })();
    await checkFollowUps({ gh, labels })();
    await learn?.().catch((error: unknown) => {
      console.warn(`Couldn't learn from runs: ${errorMessage(error)}`);
    });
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
