const MIN_LENGTH = 12;

const normal = (line: string) =>
  line
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// A rule is a duplicate when an existing line holds it, or it holds an existing line.
export const isDuplicate = ({ rule, text }: { rule: string; text: string }) => {
  const wanted = normal(rule);
  return text
    .split('\n')
    .map(normal)
    .filter((line) => line.length >= MIN_LENGTH)
    .some((line) => line.includes(wanted) || wanted.includes(line));
};
