export const COMPACT_HEADING = '## At the last compaction';

const block = (text: string) => ['```text', text.trimEnd() || '(none)', '```'];

// Drops the section an earlier compaction wrote, up to the next heading.
const withoutSection = (note: string) => {
  const lines = note.split('\n');
  const start = lines.indexOf(COMPACT_HEADING);
  if (start === -1) {
    return note;
  }
  const after = lines.slice(start + 1).findIndex((line) => line.startsWith('## '));
  const rest = after === -1 ? [] : lines.slice(start + 1 + after);
  return [...lines.slice(0, start), ...rest].join('\n');
};

// PreCompact can't reach the agent, so the hook writes the state it can see into the note.
export const compactNote = ({
  note,
  log,
  status,
}: {
  note: string;
  log: string;
  status: string;
}) => {
  const kept = withoutSection(note).trim();
  return [
    ...(kept === '' ? [] : [kept, '']),
    COMPACT_HEADING,
    '',
    'sandwright wrote this as the context compacted. Finish and commit what `git status` shows.',
    '',
    'Commits since the run began:',
    '',
    ...block(log),
    '',
    '`git status --short`:',
    '',
    ...block(status),
    '',
  ].join('\n');
};
