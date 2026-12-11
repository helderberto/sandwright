import { dirname } from 'node:path';

interface RawIssue {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly labels: readonly { readonly name: string }[];
}

const SHOWN = 10;

// Issues nobody sorted yet: what triage, or a tap on Ready, can hand to an agent.
export const unlabelledIssues = (json: string) =>
  (JSON.parse(json) as readonly RawIssue[])
    .filter(({ labels }) => labels.length === 0)
    .toSorted((a, b) => a.number - b.number)
    .slice(0, SHOWN)
    .map(({ number, title, url }) => ({ number, title, url }));

// A URL added from the page clones beside the first watched repo, as a person would.
export const cloneBase = ({ repos, home }: { repos: readonly string[]; home: string }) =>
  repos[0] === undefined ? home : dirname(repos[0]);
