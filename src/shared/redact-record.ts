import { redact as redactShapes } from './redact.ts';
import type { RunHandoff } from './handoff-types.ts';
import type { RunRecord } from './types.ts';

export const redactHandoff = ({
  handoff: { note, failedCheck },
  redact = redactShapes,
}: {
  handoff: RunHandoff;
  redact?: (text: string) => string;
}): RunHandoff => ({
  note: redact(note),
  failedCheck:
    failedCheck === null
      ? null
      : { command: redact(failedCheck.command), output: redact(failedCheck.output) },
});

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
  handoff: record.handoff === null ? null : redactHandoff({ handoff: record.handoff, redact }),
  note: record.note === null ? null : { ...record.note, text: redact(record.note.text) },
  diff:
    record.diff === null
      ? null
      : {
          ...record.diff,
          files: record.diff.files.map((file) => ({ ...file, path: redact(file.path) })),
        },
  revert:
    record.revert === null ? null : { ...record.revert, reason: redact(record.revert.reason) },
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
