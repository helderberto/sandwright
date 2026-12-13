// The one place a command keeps a value between calls, so no other code mutates a Map.
export const createSlot = <T>() => {
  const held = new Map<'value', T>();
  return {
    get: (): T | undefined => held.get('value'),
    set: (value: T): void => {
      held.set('value', value);
    },
  };
};
