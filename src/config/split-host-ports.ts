// A project may open only the host ports the machine file allows: a cloned repo can't widen access.
export const splitHostPorts = ({
  project,
  machine,
}: {
  project: readonly number[] | undefined;
  machine: readonly number[] | undefined;
}) => {
  const listed = project ?? [];
  const allowed = machine ?? [];
  return {
    open: listed.filter((port) => allowed.includes(port)),
    dropped: listed.filter((port) => !allowed.includes(port)),
  };
};
