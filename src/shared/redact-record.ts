import { redact as redactShapes } from './redact.ts';
import type { RunRecord } from './types.ts';

// Records are masked as they're written; mask again before showing one, in case an older
// sandwright wrote it, or with secret values the writer didn't know.
export const redactRecord = ({
  record,
  redact = redactShapes,
}: {
  record: RunRecord;
  redact?: (text: string) => string;
}): RunRecord => ({
  ...record,
  name: redact(record.name),
  branch: redact(record.branch),
  brief: redact(record.brief),
  error: record.error === null ? null : redact(record.error),
  prUrl: record.prUrl === null ? null : redact(record.prUrl),
  issue: record.issue === null ? null : { ...record.issue, title: redact(record.issue.title) },
  resolvedReason: record.resolvedReason === null ? null : redact(record.resolvedReason),
  activity: record.activity === null ? null : redact(record.activity),
  proposal: record.proposal === null ? null : redact(record.proposal),
  passes: record.passes.map((pass) => ({ ...pass, prompt: redact(pass.prompt) })),
  reviews: record.reviews.map((review) => ({
    ...review,
    findings: review.findings.map((finding) => ({
      ...finding,
      file: redact(finding.file),
      problem: redact(finding.problem),
    })),
  })),
});
