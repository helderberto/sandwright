import type { ReviewFinding, RunRecord, RunReview } from '@/lib/types';
import { cn } from '@/lib/utils';

const VERDICT_LABEL: Record<RunReview['verdict'], string> = {
  approve: 'Approved',
  changes: 'Changes asked',
};

const place = ({ file, line }: ReviewFinding) => (line === null ? file : `${file}:${line}`);

const Round = ({ review }: { readonly review: RunReview }) => (
  <li className="py-1.5 text-sm">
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
    {review.findings.length === 0 ? null : (
      <ul className="mt-1 flex flex-col gap-1 rounded-md border bg-muted/50 p-3 font-mono text-xs break-words">
        {review.findings.map((finding) => (
          <li key={`${place(finding)} ${finding.problem}`}>
            {finding.file === '' ? null : (
              <span className="text-muted-foreground">{place(finding)}</span>
            )}{' '}
            <span>{finding.problem}</span>
          </li>
        ))}
      </ul>
    )}
  </li>
);

// Each review round. Findings are agent text: plain text, masked by the server.
export const RunReviews = ({ run }: { readonly run: RunRecord }) => {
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
          <Round key={review.round} review={review} />
        ))}
      </ol>
    </section>
  );
};
