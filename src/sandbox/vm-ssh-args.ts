import { quote } from './vm-shell-quote.ts';

export interface Forward {
  // The unix socket that appears in the VM.
  readonly guest: string;
  // The unix socket on the Mac it leads to.
  readonly host: string;
}

// One ssh connection per command, with its own forwards, so nothing is shared between commands.
// The forwards go away with the connection.
export const sshArgs = ({
  config,
  alias,
  forwards,
  script,
}: {
  config: string;
  alias: string;
  forwards: readonly Forward[];
  script: string;
}): readonly string[] => [
  '-F',
  config,
  '-o',
  'ControlMaster=no',
  '-o',
  'ControlPath=none',
  '-o',
  'ExitOnForwardFailure=yes',
  '-o',
  'LogLevel=ERROR',
  ...forwards.flatMap(({ guest, host }) => ['-R', `${guest}:${host}`]),
  alias,
  '--',
  `sh ${quote(script)}`,
];
