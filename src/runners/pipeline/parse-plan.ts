export const PLAN_SIGNAL = '<plan>';

export const NO_PLAN = 'The agent printed an empty plan.';

export const PLAN_CAP = 1800;

// The plan the agent printed, from its last <plan> to a closing tag or the end of its output.
export const parsePlan = (stdout: string): string => {
  const after = stdout.slice(stdout.lastIndexOf(PLAN_SIGNAL) + PLAN_SIGNAL.length);
  const plan = after.split('</plan>')[0]?.trim() ?? '';
  return plan === '' ? NO_PLAN : plan.slice(0, PLAN_CAP);
};
