import { commandHelp } from './command-help.ts';
import { COMMAND } from './constants.ts';
import { COMMAND_SPECS } from './command-specs.ts';

describe('commandHelp', () => {
  it('shows the command’s usage and an example', () => {
    expect(commandHelp('status')).toBe(
      [
        'Usage: sandwright status [--once | --json | --watch]',
        '',
        'Example:',
        '  sandwright status --json',
        '',
        'Every command and option: sandwright help',
      ].join('\n'),
    );
  });

  it('is null for a command it doesn’t know', () => {
    expect(commandHelp('nope')).toBeNull();
  });

  it('has a spec, with an example, for every command', () => {
    const named = COMMAND_SPECS.map(({ name }) => name);
    expect(named.toSorted()).toEqual(Object.values(COMMAND).toSorted());
    expect(COMMAND_SPECS.every(({ example }) => example.length > 0)).toBe(true);
  });
});
