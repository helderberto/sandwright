export type LabelRole =
  | 'ready'
  | 'human'
  | 'waiting'
  | 'priorityHigh'
  | 'priorityLow'
  | 'area'
  | 'refactor'
  | 'flaky'
  | 'health'
  | 'plan'
  | 'planOk'
  | 'chore';

// The name each role has in a repo. For area, the prefix before an area's name.
export type LabelNames = Readonly<Record<LabelRole, string>>;

export interface LabelSpec {
  readonly role: LabelRole;
  readonly color: string;
  readonly description: string;
}
