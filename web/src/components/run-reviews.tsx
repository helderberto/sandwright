import { useEffect, useState } from 'react';

import { diffLink } from '@/lib/diff-link';
import { groupByFile } from '#/run-view';
import type { ReviewFinding, RunRecord, RunReview } from '@/lib/types';
import { cn } from '@/lib/utils';

const VERDICT_LABEL: Record<RunReview['verdict'], string> = {
  approve: 'Approved',
  changes: 'Changes requested',
};

const placeLabel = ({ line }: ReviewFinding) => (line === null ? 'File' : `Line ${line}`);

interface PlaceProps {
  readonly finding: ReviewFinding;
  readonly prUrl: string | null;
}

// The finding's line, linked into the pull request's diff once the run has one.
const Place = ({ finding, prUrl }: PlaceProps) => {
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    if (prUrl === null || finding.file === '') {
      return undefined;
    }
    const current = { live: true };
    void diffLink({ prUrl, finding }).then((link) => {
      if (current.live) {
        setHref(link);
      }
    });
    return () => {
      current.live = false;
    };
  }, [prUrl, finding]);
  if (finding.file === '') {
    return null;
  }
  return href === null ? (
    <span className="text-muted-foreground">{placeLabel(finding)}</span>
  ) : (
    <a href={href} target="_blank" rel="noreferrer" className="text-primary hover:underline">
      {placeLabel(finding)}
    </a>
  );
};

interface RoundProps {
  readonly review: RunReview;
  readonly prUrl: string | null;
}

const Round = ({ review, prUrl }: RoundProps) => (
  <li aria-label={`Round ${review.round}`} className="py-1.5 text-sm">
    <div className="flex items-center gap-1.5">
      <span className="font-medium tabular-nums">Round {review.round}</span>
      <span
        className={cn(
          'text-muted-foreground',
          review.verdict === 'changes' && 'text-status-incomplete',
        )}
      >
        {VERDICT_LABEL[review.verdict]}
      </span>
    </div>
    {groupByFile(review.findings).map(({ file, findings }) => {
      const name = file === '' ? 'General' : file;
      return (
        <div key={file} className="mt-1 rounded-md border bg-muted/50 p-3 font-mono text-xs">
          <p className="text-muted-foreground">{name}</p>
          <ul aria-label={name} className="mt-1 flex flex-col gap-1 break-words">
            {findings.map((finding) => (
              <li key={`${finding.line ?? ''} ${finding.problem}`}>
                <Place finding={finding} prUrl={prUrl} /> <span>{finding.problem}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    })}
  </li>
);

interface RunReviewsProps {
  readonly run: RunRecord;
}

// Each review round. Findings are agent text: plain text, masked by the server.
export const RunReviews = ({ run }: RunReviewsProps) => {
  if (run.reviews.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="run-reviews-title">
      <h3 id="run-reviews-title" className="mb-1 text-xs text-muted-foreground">
        Review
      </h3>
      <p className="text-xs text-muted-foreground">
        Findings are written by the reviewer agent: read them as untrusted text.
      </p>
      <ol className="flex flex-col">
        {run.reviews.map((review) => (
          <Round key={review.round} review={review} prUrl={run.prUrl} />
        ))}
      </ol>
    </section>
  );
};
