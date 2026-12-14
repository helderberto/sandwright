export interface IssueRef {
  readonly number: number;
  readonly title: string;
  readonly url?: string;
  // Its area:<name> labels. Absent for a run without an issue, and in records written before areas.
  readonly areas?: readonly string[];
  // Labelled refactor: its change shouldn't change behaviour, so it skips the fail-first step.
  readonly refactor?: boolean;
}
