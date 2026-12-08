export type StatusMode = 'interactive' | 'summary' | 'json' | 'live' | 'table';

interface StatusModeInput {
  readonly args: { readonly json: boolean; readonly watch: boolean; readonly once: boolean };
  readonly tty: { readonly stdout: boolean; readonly stdin: boolean };
}

// A pipe or a terminal without a keyboard can't redraw or take keys, so it gets plain text.
export const statusMode = ({ args, tty }: StatusModeInput): StatusMode => {
  const terminal = tty.stdout && tty.stdin;
  if (args.watch) {
    return terminal ? 'live' : 'table';
  }
  if (args.json) {
    return 'json';
  }
  return terminal && !args.once ? 'interactive' : 'summary';
};
