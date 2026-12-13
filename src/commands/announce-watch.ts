export const announceWatch = ({
  stamp,
  pollMs,
  log,
}: {
  stamp: string;
  pollMs: number;
  log: (line: string) => void;
}) => {
  log(
    `watch  batch: ${stamp}  checks every ${pollMs / 60_000}m for ready issues, until Ctrl-C or sandwright stop --batch ${stamp}`,
  );
};
