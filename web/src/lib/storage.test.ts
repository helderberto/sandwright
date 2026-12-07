import { readStored, store } from './storage';

const stubStorage = (storage: Partial<Storage>) => {
  vi.stubGlobal('window', { localStorage: storage });
};

describe('storage', () => {
  it('reads back what it stored', () => {
    const values = new Map<string, string>();
    stubStorage({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
    });

    store({ key: 'k', value: 'v' });

    expect(readStored('k')).toBe('v');
  });

  it('reads null and stores nothing when storage is off', () => {
    const blocked = () => {
      throw new Error('SecurityError');
    };
    stubStorage({ getItem: blocked, setItem: blocked });

    expect(() => {
      store({ key: 'k', value: 'v' });
    }).not.toThrow();
    expect(readStored('k')).toBeNull();
  });
});
