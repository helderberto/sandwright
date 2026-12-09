import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { postFindings, postReplies, publishRun } from '#/issues';
import { checkBranch } from '#/merge';
import { REVIEW_VERDICT, type Job, type PostReview, type PullRef, type Settings } from '#/shared';

interface FoundPull {
  readonly number: number;
  readonly url: string;
}

// An open pull request from the branch: an earlier round may have opened it.
const openPull = async ({ gh, branch }: { gh: Exec; branch: string }): Promise<PullRef | null> => {
  const found = JSON.parse(
    await gh(['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number,url']),
  ) as readonly FoundPull[];
  const [first] = found;
  return first === undefined ? null : { ...first, branch };
};

const pullFromUrl = ({ url, branch }: { url: string; branch: string }): PullRef => ({
  number: Number(/\/pull\/(\d+)/.exec(url)?.[1]),
  url,
  branch,
});

// The review of a run's pull request, from the host, where gh and git live. The first round opens
// the pull request as a draft, or the run adopted one. Every round pushes, answers the author's
// replies, and posts the review. An approval marks a pull request it opened ready, unless merging
// is off. Anything that fails, a branch it may not push included, resolves to null: the run keeps
// the in-sandbox review.
export const reviewOnPull =
  ({
    job,
    tools,
    secrets,
    labels,
    settings,
    merge,
    log,
  }: {
    job: Job;
    tools: { gh: Exec; git: Exec };
    secrets: readonly string[];
    labels: LabelNames;
    settings: Settings;
    merge: boolean;
    log: (text: string) => void;
  }): PostReview =>
  async ({ review, replies, previous, failFirst }) => {
    const { gh, git } = tools;
    const { branch, issue } = job;
    try {
      if (issue === null) {
        return null;
      }
      const known = previous?.pull ?? job.pull ?? (await openPull({ gh, branch }));
      const pull =
        known === null
          ? pullFromUrl({
              url: await publishRun({
                tools,
                run: {
                  branch,
                  issue,
                  secrets,
                  labels,
                  pullRequest: settings.pullRequest,
                  draft: true,
                  reviews: [],
                  ...(failFirst && { failFirst }),
                },
              }),
              branch,
            })
          : known;
      if (known !== null) {
        await checkBranch({ git, branch, secrets, then: 'push it yourself' });
        await git(['push', 'origin', branch]);
      }
      if (previous !== null && replies.length > 0) {
        await postReplies({ gh, previous, replies, secrets });
      }
      const posted = await postFindings({ tools, run: { pull, review, secrets } });
      const opened = job.pull === null;
      if (
        review.verdict === REVIEW_VERDICT.approve &&
        opened &&
        merge &&
        !settings.pullRequest.draft
      ) {
        await gh(['pr', 'ready', String(pull.number)]).catch((error: unknown) =>
          log(`\nsandwright: could not mark ${pull.url} ready: ${String(error)}\n`),
        );
      }
      return posted;
    } catch (error) {
      log(`\nsandwright: review stays in the sandbox: ${String(error)}\n`);
      return null;
    }
  };
