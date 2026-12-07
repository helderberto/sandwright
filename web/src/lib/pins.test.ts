import { livePins, PINS_KEY, readPins, togglePin, writePins, type PinStorage } from './pins';

const WEB = '/Users/me/code/web';
const API = '/Users/me/code/api';

const memoryStorage = (): PinStorage => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
};

const blocked = (): PinStorage => {
  throw new Error('The operation is insecure.');
};

describe('pins', () => {
  it('starts with no pins', () => {
    const storage = memoryStorage();

    expect(readPins(() => storage)).toEqual([]);
  });

  it('stores pins in local storage, so they survive a reload', () => {
    const storage = memoryStorage();

    writePins(() => storage, [WEB, API]);

    expect(storage.getItem(PINS_KEY)).toBe(JSON.stringify([WEB, API]));
    expect(readPins(() => storage)).toEqual([WEB, API]);
  });

  it('ignores a stored value that is not a list of paths', () => {
    const storage = memoryStorage();

    storage.setItem(PINS_KEY, '{"a":1}');
    expect(readPins(() => storage)).toEqual([]);

    storage.setItem(PINS_KEY, 'not json');
    expect(readPins(() => storage)).toEqual([]);

    storage.setItem(PINS_KEY, JSON.stringify([WEB, 3]));
    expect(readPins(() => storage)).toEqual([WEB]);
  });

  it('works when storage is blocked', () => {
    expect(() => {
      writePins(blocked, [WEB]);
    }).not.toThrow();
    expect(readPins(blocked)).toEqual([]);
  });

  it('pins a project at the end, and unpins a pinned one', () => {
    expect(togglePin([WEB], API)).toEqual([WEB, API]);
    expect(togglePin([WEB, API], WEB)).toEqual([API]);
  });

  it('drops pins of projects with no runs', () => {
    expect(livePins({ pins: [WEB, API], repos: [API] })).toEqual([API]);
  });
});
