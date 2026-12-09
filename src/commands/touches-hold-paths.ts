const trimmed = (path: string) => path.replace(/\/+$/, '');

// A file counts when it is a held path, or inside a held folder.
export const touchesHoldPaths = ({
  files,
  holdPaths,
}: {
  files: readonly string[];
  holdPaths: readonly string[];
}) =>
  files.some((file) =>
    holdPaths.some((hold) => file === trimmed(hold) || file.startsWith(`${trimmed(hold)}/`)),
  );
