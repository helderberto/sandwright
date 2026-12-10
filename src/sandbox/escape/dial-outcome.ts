export const DIAL_OUTCOME = {
  connected: 'connected',
  blocked: 'blocked',
  timedOut: 'timed-out',
  unknown: 'unknown',
} as const;

export type DialOutcome = (typeof DIAL_OUTCOME)[keyof typeof DIAL_OUTCOME];

// 124 is `timeout`'s; 142 is a command ended by SIGALRM.
const TIMEOUT_EXITS = ['124', '142'];
const TIMED_OUT = /timed out|timeout(?!: command not found)/i;
// What the kernel, the sandbox or the proxy says when it refuses a connection.
const BLOCKED =
  /refused|unreachable|no route|not permitted|permission denied|denied|forbidden|403/i;

// How a dial attempt ended. Only `blocked` proves the sandbox refused it: a timeout proves nothing.
export const classifyDial = (output: string): DialOutcome => {
  const exit = /rc=(\d+)/.exec(output)?.[1];
  if (exit === '0') {
    return DIAL_OUTCOME.connected;
  }
  if ((exit !== undefined && TIMEOUT_EXITS.includes(exit)) || TIMED_OUT.test(output)) {
    return DIAL_OUTCOME.timedOut;
  }
  return BLOCKED.test(output) ? DIAL_OUTCOME.blocked : DIAL_OUTCOME.unknown;
};
