export const readStored = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const store = (options: { readonly key: string; readonly value: string }): void => {
  try {
    window.localStorage.setItem(options.key, options.value);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};
