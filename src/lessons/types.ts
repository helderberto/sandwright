export type LessonKind = 'revert' | 'rework' | 'owner-edit';

// What went wrong on a run, with the evidence the rule is drafted from.
export interface LessonEvent {
  readonly kind: LessonKind;
  readonly runId: string;
  readonly pr: string;
  // Untrusted text: a diff, or the reviewer's findings.
  readonly excerpt: string;
}
