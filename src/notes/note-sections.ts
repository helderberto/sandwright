interface Label {
  readonly name: string;
  readonly rest: string;
}

const HEADING = /^#{1,6}\s+(.+?)\s*$/;
const BOLD = /^(?:[-*]\s+)?\*\*(.+?):?\*\*:?\s*(.*)$/;

const labelOf = (line: string): Label | null => {
  const heading = HEADING.exec(line);
  if (heading !== null) {
    return { name: heading[1] ?? '', rest: '' };
  }
  const bold = BOLD.exec(line);
  return bold === null ? null : { name: bold[1] ?? '', rest: bold[2] ?? '' };
};

// One section of a handoff note, by its heading or bold label. Empty when the note has none.
export const noteSection = ({ note, name }: { note: string; name: string }) => {
  const lines = note.split('\n');
  const start = lines.findIndex((line) => labelOf(line)?.name.toLowerCase() === name.toLowerCase());
  if (start === -1) {
    return '';
  }
  const after = lines.slice(start + 1);
  const end = after.findIndex((line) => labelOf(line) !== null);
  const body = end === -1 ? after : after.slice(0, end);
  return [labelOf(lines[start] ?? '')?.rest ?? '', ...body].join('\n').trim();
};
