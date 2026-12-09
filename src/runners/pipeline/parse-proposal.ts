export const PROPOSAL_TAG = 'proposal';

const TAGGED = new RegExp(`<${PROPOSAL_TAG}>([\\s\\S]*?)</${PROPOSAL_TAG}>`, 'g');

// A change to a guarded path the agent may not make, with its exact content, for a person to apply.
export const parseProposal = (stdout: string): string | null => {
  const last = [...stdout.matchAll(TAGGED)].at(-1)?.[1]?.trim() ?? '';
  return last === '' ? null : last;
};
