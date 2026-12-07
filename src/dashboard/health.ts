export const health = async ({
  version,
  installedVersion,
}: {
  readonly version: string;
  readonly installedVersion?: () => Promise<string>;
}) => {
  const installed = installedVersion === undefined ? version : await installedVersion();
  return { ok: true, version, installed, outdated: installed !== version };
};
