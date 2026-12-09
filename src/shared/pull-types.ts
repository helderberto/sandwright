// An open pull request a run works on, pushing to its branch instead of opening a new one.
export interface PullRef {
  readonly number: number;
  readonly url: string;
  readonly branch: string;
}
