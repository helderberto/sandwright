import { ACTION_KEYS, PROMPT_KEYS } from './action-keys.ts';

const names = (bindings: typeof ACTION_KEYS) =>
  bindings.flatMap((binding) => binding.keys.map((key) => key.name));

describe('ACTION_KEYS', () => {
  it('maps one key per action, in the runs pane only', () => {
    expect(names(ACTION_KEYS)).toEqual(['c', 'r', 'e', 's', 'x', 'n']);
    expect(ACTION_KEYS.every((binding) => binding.scopes.join() === 'runs')).toBe(true);
    expect(ACTION_KEYS[0]?.keys[0]?.event).toEqual({ type: 'act', action: 'continue' });
  });
});

describe('PROMPT_KEYS', () => {
  it('submits the note on enter and the confirm on y, and cancels on esc', () => {
    const scoped = (scope: 'note' | 'confirm') =>
      PROMPT_KEYS.filter((binding) => binding.scopes.includes(scope)).flatMap(
        (binding) => binding.keys,
      );

    expect(scoped('note').find((key) => key.name === 'enter')?.event).toEqual({ type: 'submit' });
    expect(scoped('confirm').find((key) => key.name === 'y')?.event).toEqual({ type: 'submit' });
    expect(scoped('confirm').find((key) => key.name === 'escape')?.event).toEqual({
      type: 'close',
    });
  });
});
