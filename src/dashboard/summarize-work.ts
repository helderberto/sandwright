export interface WorkCommit {
  readonly sha: string;
  readonly subject: string;
}

export interface WorkSummary {
  readonly commits: readonly WorkCommit[];
  readonly files: number;
  readonly added: number;
  readonly removed: number;
}

const nonEmpty = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

// A binary file's numstat counts are "-": it counts as a file, with no lines.
const count = (text: string | undefined) => {
  const parsed = Number(text);
  return Number.isInteger(parsed) ? parsed : 0;
};

const toCommit = (line: string): WorkCommit => {
  const [sha = '', ...subject] = line.split(' ');
  return { sha, subject: subject.join(' ') };
};

// log: `git log --reverse --format='%h %s'`. numstat: `git diff --numstat`.
export const summarizeWork = ({ log, numstat }: { log: string; numstat: string }): WorkSummary => {
  const rows = nonEmpty(numstat).map((line) => line.split('\t'));
  return {
    commits: nonEmpty(log).map(toCommit),
    files: rows.length,
    added: rows.reduce((sum, [added]) => sum + count(added), 0),
    removed: rows.reduce((sum, [, removed]) => sum + count(removed), 0),
  };
};
