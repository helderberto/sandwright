export interface Issue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly url: string;
  readonly parent: number | null;
}

export interface Spec {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly comments: readonly string[];
}
