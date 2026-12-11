// The stamp a run id ends with: date, time, a same-minute counter, and -retry.
const STAMP = /-\d{8}-\d{4}(-\d+)?(-retry)?$/;
const ISSUE = /^(\d+)-/;

// A run as people name it: #33 for an issue run, the brief's name otherwise.
export const runLabel = (id: string) => {
  const name = id.replace(STAMP, '');
  if (name === id) {
    return id;
  }
  const rest = name.slice(name.indexOf('-') + 1);
  const issue = ISSUE.exec(rest)?.[1];
  return issue === undefined ? rest : `#${issue}`;
};
