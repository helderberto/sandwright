export const NEEDS_YOU_TAG = 'needs-you';

const TAGGED = new RegExp(`<${NEEDS_YOU_TAG}>([\\s\\S]*?)</${NEEDS_YOU_TAG}>`, 'g');

const MAX_CRITERIA = 20;
const MAX_CRITERION = 500;

// The criteria only a person can check, one per line of the agent's last <needs-you> block.
export const parseNeedsYou = (stdout: string): readonly string[] => {
  const last = [...stdout.matchAll(TAGGED)].at(-1)?.[1] ?? '';
  return last
    .split('\n')
    .map((line) =>
      line
        .replace(/^\s*(?:[-*]\s*)?(?:\[[ xX]\]\s*)?/, '')
        .trim()
        .slice(0, MAX_CRITERION),
    )
    .filter((line) => line !== '')
    .slice(0, MAX_CRITERIA);
};
