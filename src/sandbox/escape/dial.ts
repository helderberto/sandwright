// Perl ships with macOS and Linux. macOS before 27 has no `timeout`, so the bound is an alarm.
export const dialCommand = ({ host, port }: { host: string; port: number }) =>
  `perl -e 'alarm 8; exec @ARGV' bash -c 'exec 3<>/dev/tcp/${host}/${port}'`;
