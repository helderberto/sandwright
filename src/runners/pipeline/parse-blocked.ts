export const BLOCKED_SIGNAL = '<blocked>';
export const COMPLETE_SIGNAL = '<promise>COMPLETE</promise>';

export const NO_REASON = "The agent said it's blocked, but gave no reason.";

// The reason is meant to be one or two sentences: anything past this is noise in a run list.
const MAX_REASON = 500;

// What the agent said it needs, from its last <blocked> to a closing tag or the end of its output.
export const parseBlocked = (stdout: string): string => {
  const after = stdout.slice(stdout.lastIndexOf(BLOCKED_SIGNAL) + BLOCKED_SIGNAL.length);
  const reason = after.split('</blocked>')[0]?.replaceAll(/\s+/g, ' ').trim() ?? '';
  return reason === '' ? NO_REASON : reason.slice(0, MAX_REASON);
};
