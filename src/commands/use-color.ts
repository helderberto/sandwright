// Colour and symbols only on a terminal, and never with NO_COLOR set (no-color.org).
export const useColor = ({
  isTTY,
  env,
}: {
  isTTY: boolean | undefined;
  env: Readonly<Record<string, string | undefined>>;
}) => isTTY === true && (env.NO_COLOR ?? '') === '';
