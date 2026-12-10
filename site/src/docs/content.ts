import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface DocHeading {
  readonly id: string;
  readonly text: string;
  readonly depth: number;
}

export interface DocPage {
  readonly page: string;
  readonly title: string;
  readonly summary: string;
  readonly html: string;
  readonly markdown: string;
  readonly headings: readonly DocHeading[];
}

export interface NavLink {
  readonly page: string;
  readonly label: string;
}

export interface NavGroup {
  readonly heading: string;
  readonly links: readonly NavLink[];
}

export interface IndexEntry {
  readonly page: string;
  readonly label: string;
  readonly about: string;
}

export interface DocsData {
  readonly pages: readonly DocPage[];
  readonly nav: readonly NavGroup[];
  readonly index: {
    readonly guides: readonly IndexEntry[];
    readonly built: readonly IndexEntry[];
  };
}

// Build-time only: the prepare step writes this file from docs/.
export const loadDocs = (root: string = process.cwd()): DocsData =>
  JSON.parse(readFileSync(join(root, '.generated/docs.json'), 'utf8'));
