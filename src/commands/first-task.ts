// The line after the setup: what gets the first run going.
export const firstTask = ({
  ready,
  watched,
  repo,
}: {
  ready: number;
  watched: boolean;
  repo: string;
}) => {
  const start = `cd ${repo} && sandwright run --issues`;
  if (ready === 0) {
    return `Next: cd ${repo} && sandwright triage, so an agent picks the issues it can finish. Or label one agent-ready.`;
  }
  return watched
    ? `The watch starts these on its own. To start now: ${start}`
    : `Start them: ${start}`;
};
