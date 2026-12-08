import { statusMode } from './status-mode.ts';

const ARGS = { json: false, watch: false, once: false };
const TERMINAL = { stdout: true, stdin: true };
const PIPE = { stdout: false, stdin: true };

describe('statusMode', () => {
  it('opens the interactive view on a terminal', () => {
    expect(statusMode({ args: ARGS, tty: TERMINAL })).toBe('interactive');
  });

  it('prints the summary in a pipe', () => {
    expect(statusMode({ args: ARGS, tty: PIPE })).toBe('summary');
  });

  it('prints the summary without a keyboard', () => {
    expect(statusMode({ args: ARGS, tty: { stdout: true, stdin: false } })).toBe('summary');
  });

  it('prints the summary with --once on a terminal', () => {
    expect(statusMode({ args: { ...ARGS, once: true }, tty: TERMINAL })).toBe('summary');
  });

  it('prints JSON with --json, on a terminal too', () => {
    expect(statusMode({ args: { ...ARGS, json: true }, tty: TERMINAL })).toBe('json');
  });

  it('watches the table live with --watch on a terminal', () => {
    expect(statusMode({ args: { ...ARGS, watch: true }, tty: TERMINAL })).toBe('live');
  });

  it('prints the table once with --watch in a pipe', () => {
    expect(statusMode({ args: { ...ARGS, watch: true }, tty: PIPE })).toBe('table');
  });
});
