import { parseCompletionArgs } from './parse-completion-args.ts';

describe('parseCompletionArgs', () => {
  it.each(['bash', 'zsh', 'fish'])('reads the shell %s', (shell) => {
    expect(parseCompletionArgs([shell])).toEqual({ shell });
  });

  it('reads the hidden --run-ids the scripts call', () => {
    expect(parseCompletionArgs(['--run-ids'])).toEqual({ runIds: true });
  });

  it.each([[[]], [['powershell']], [['zsh', 'bash']]])('refuses %j', (argv) => {
    expect(() => parseCompletionArgs(argv)).toThrow('Usage: sandwright completion <bash|zsh|fish>');
  });
});
