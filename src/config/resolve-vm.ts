// The machine file decides whether VM mode is available: `true` lets a project ask for it, and
// `"always"` runs every project in it. A project's own request counts only when the machine allows it.
export const resolveVm = ({
  project,
  machine,
}: {
  project: boolean | undefined;
  machine: boolean | 'always' | undefined;
}) => {
  const on = machine === 'always' || (machine === true && project === true);
  return { on, dropped: project === true && !on };
};
