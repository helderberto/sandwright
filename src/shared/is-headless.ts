// A Linux host with no display: a server, where nobody logs in and nothing sleeps.
export const isHeadless = ({
  platform,
  env,
}: {
  platform: NodeJS.Platform;
  env: Readonly<Record<string, string | undefined>>;
}) => platform === 'linux' && !env.DISPLAY && !env.WAYLAND_DISPLAY;
