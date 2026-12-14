export type EvidenceTheme = 'light' | 'dark';

// A project's command that photographs its pages, run once per theme and width.
export interface EvidenceConfig {
  readonly command: string;
  readonly widths: readonly number[];
  readonly themes: readonly EvidenceTheme[];
}

// An image the command wrote, still on the host. name is `<theme>-<width>-<file>`.
export interface EvidenceImage {
  readonly name: string;
  readonly path: string;
}

// An image on the run's pull request.
export interface EvidenceLink {
  readonly name: string;
  readonly url: string;
}
