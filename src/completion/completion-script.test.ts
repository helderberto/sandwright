import { completionScript } from './completion-script.ts';
import type { CompletionCommand } from './types.ts';

const commands: readonly CompletionCommand[] = [
  { name: 'run', flags: ['--issues', '--no-merge'], runIds: false },
  { name: 'stop', flags: ['--batch'], runIds: true },
  { name: 'init', flags: [], runIds: false },
  { name: 'completion', flags: ['bash', 'zsh', 'fish'], runIds: false },
];

const RUN_IDS = 'sandwright completion --run-ids';

describe('completionScript', () => {
  describe('bash', () => {
    const script = completionScript({ shell: 'bash', commands });

    it('lists the commands', () => {
      expect(script).toContain('compgen -W "run stop init completion"');
    });

    it('lists each command’s flags', () => {
      expect(script).toContain('run) words="--issues --no-merge"');
    });

    it('lists run ids from the state folder for commands that take one', () => {
      expect(script).toContain(`stop) words="--batch $(${RUN_IDS} 2>/dev/null)"`);
    });

    it('registers for sandwright', () => {
      expect(script).toContain('complete -o default -F _sandwright sandwright');
    });
  });

  describe('zsh', () => {
    const script = completionScript({ shell: 'zsh', commands });

    it('lists the commands', () => {
      expect(script).toContain('compadd -- run stop init completion');
    });

    it('lists each command’s flags', () => {
      expect(script).toContain('run) compadd -- --issues --no-merge');
    });

    it('lists run ids from the state folder for commands that take one', () => {
      expect(script).toContain(`stop) compadd -- --batch \${(f)"$(${RUN_IDS} 2>/dev/null)"}`);
    });

    it('registers for sandwright', () => {
      expect(script).toMatch(/^#compdef sandwright/);
      expect(script).toContain('compdef _sandwright sandwright');
    });
  });

  describe('fish', () => {
    const script = completionScript({ shell: 'fish', commands });

    it('lists the commands', () => {
      expect(script).toContain(
        "complete -c sandwright -f -n __fish_use_subcommand -a 'run stop init completion'",
      );
    });

    it('lists each command’s flags', () => {
      expect(script).toContain(
        "complete -c sandwright -n '__fish_seen_subcommand_from run' -l issues",
      );
      expect(script).toContain(
        "complete -c sandwright -n '__fish_seen_subcommand_from run' -l no-merge",
      );
    });

    it('lists run ids from the state folder for commands that take one', () => {
      expect(script).toContain(
        `complete -c sandwright -f -n '__fish_seen_subcommand_from stop' -a '(${RUN_IDS} 2>/dev/null)'`,
      );
    });
  });

  it('completes the shells after completion', () => {
    expect(completionScript({ shell: 'bash', commands })).toContain(
      'completion) words="bash zsh fish"',
    );
  });
});
