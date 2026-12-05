// The flag beats the machine config, which beats the default: awake.
export const keepAwakeFor = ({
  cli,
  machine,
}: {
  cli: boolean | null;
  machine: boolean | undefined;
}) => cli ?? machine ?? true;
